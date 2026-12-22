// V3 Mission & Street Race Manager — includes Cutscene Camera Pan & Police Escape support
import * as THREE from 'three';
import { createVehicleMesh } from '../entities/vehicleMesh.js';

export class MissionManager {
  constructor(scene, city) {
    this.scene = scene;
    this.city = city;
    this.mode = 'freeroam'; // freeroam | mission | race
    this.activeMission = null;
    this.checkpointIndex = 0;
    this.timeLeft = 0;
    this.raceTime = 0;
    this.startDamage = 0;

    // Cutscene camera pan on mission start
    this.cutsceneTimer = 0;
    this.cutsceneFocus = new THREE.Vector3();

    this.beacon = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.48, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.6;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 5.2, 85, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 42.5;
    this.beacon.add(ring, beam);
    this.beacon.visible = false;
    this.scene.add(this.beacon);

    // Sleek translucent 3D chevron guiding arrow (never blocks view as a flat octagon)
    this.arrow = new THREE.Group();
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.8 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 1.05), arrowMat);
    shaft.position.z = -0.35;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.9, 4), arrowMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.52;
    this.arrow.add(shaft, tip);
    this.arrow.visible = false;
    this.scene.add(this.arrow);

    this.rivals = [];
    const rivalColors = ['#dc2626', '#eab308', '#9333ea'];
    for (let i = 0; i < 3; i++) {
      const mesh = createVehicleMesh('car', rivalColors[i]);
      mesh.visible = false;
      this.scene.add(mesh);
      this.rivals.push({ mesh, cpIndex: 1, speed: 20 + i * 2.4 });
    }
  }

  getCurrentTarget() {
    if (this.mode === 'mission' && this.activeMission) {
      const key = this.activeMission.checkpoints[this.checkpointIndex];
      return this.city.locations[key] || null;
    }
    if (this.mode === 'race') {
      return this.city.raceRoute[this.checkpointIndex] || null;
    }
    return null;
  }

  startMission(mission, player, police) {
    this.stop();
    this.mode = 'mission';
    this.activeMission = mission;
    this.checkpointIndex = 0;
    this.timeLeft = mission.timeLimit;
    this.startDamage = player.damage;

    if (mission.requiredVehicle) {
      player.setVehicle(mission.requiredVehicle);
      player.fuel = 100;
      player.damage = 0;
      if (mission.spawnAt) {
        player.position.set(mission.spawnAt.x, 0.3, mission.spawnAt.z);
        player.rotY = mission.spawnAt.rotY || 0;
        player.velocity.set(0, 0, 0);
        player.speed = 0;
      }
    }

    if (mission.triggerPoliceHeat && police) {
      police.addHeat(mission.triggerPoliceHeat);
    }

    this._updateBeacon();
    const target = this.getCurrentTarget();
    if (target) {
      this.cutsceneTimer = 2.1;
      this.cutsceneFocus.set(target.x, 4, target.z);
    }
  }

  startRace(player) {
    this.stop();
    this.mode = 'race';
    this.checkpointIndex = 1;
    this.raceTime = 0;

    const start = this.city.raceRoute[0];
    player.position.set(start.x - 2, 0, start.z);
    player.rotY = Math.PI / 2;
    player.velocity.set(0, 0, 0);
    player.speed = 0;

    this.rivals.forEach((r, idx) => {
      r.mesh.visible = true;
      r.cpIndex = 1;
      r.mesh.position.set(start.x - 7 - idx * 5.5, 0, start.z + (idx % 2 === 0 ? -4.5 : 4.5));
      r.mesh.rotation.y = Math.PI / 2;
    });

    this._updateBeacon();
  }

  stop() {
    this.mode = 'freeroam';
    this.activeMission = null;
    this.cutsceneTimer = 0;
    this.beacon.visible = false;
    this.arrow.visible = false;
    this.rivals.forEach((r) => { r.mesh.visible = false; });
  }

  _updateBeacon() {
    const target = this.getCurrentTarget();
    if (!target) {
      this.beacon.visible = false;
      this.arrow.visible = false;
      return;
    }
    this.beacon.position.set(target.x, 0, target.z);
    this.beacon.visible = true;
    this.arrow.visible = true;
  }

  update(dt, activeEntity, playerVehicle, police, callbacks) {
    if (this.cutsceneTimer > 0) {
      this.cutsceneTimer -= dt;
    }

    const target = this.getCurrentTarget();
    if (!target) return null;

    this.beacon.rotation.y += dt * 1.5;
    this.arrow.position.set(activeEntity.position.x, activeEntity.position.y + 4.4 + Math.sin(performance.now() * 0.006) * 0.25, activeEntity.position.z);
    this.arrow.lookAt(target.x, this.arrow.position.y, target.z);

    if (this.mode === 'mission' && this.activeMission) {
      this.timeLeft -= dt;
      const damageTaken = playerVehicle.damage - this.startDamage;
      if (damageTaken > this.activeMission.maxDamage) {
        const m = this.activeMission;
        this.stop();
        callbacks.onMissionFail(m, 'Too much vehicle damage!');
        return null;
      }
      if (this.timeLeft <= 0) {
        const m = this.activeMission;
        this.stop();
        callbacks.onMissionFail(m, 'Time ran out! সময় শেষ!');
        return null;
      }

      const dist = Math.hypot(activeEntity.position.x - target.x, activeEntity.position.z - target.z);
      const hitRadius = playerVehicle && playerVehicle.spec.isAircraft ? 22 : 14;
      if (dist < hitRadius) {
        this.checkpointIndex++;
        if (this.checkpointIndex >= this.activeMission.checkpoints.length) {
          if (this.activeMission.type === 'POLICE ESCAPE' && police && police.wantedStars > 0) {
            police.clear();
          }
          const m = this.activeMission;
          const timeRemaining = Math.round(this.timeLeft);
          this.stop();
          callbacks.onMissionComplete(m, timeRemaining);
          return null;
        } else {
          callbacks.onCheckpoint(this.checkpointIndex, this.activeMission.checkpoints.length);
          this._updateBeacon();
        }
      }

      return {
        type: this.activeMission.type,
        title: `${this.activeMission.title} (${this.checkpointIndex + 1}/${this.activeMission.checkpoints.length})`,
        desc: this.activeMission.titleBn,
        timer: `${Math.max(0, Math.ceil(this.timeLeft))}s`,
      };
    }

    if (this.mode === 'race') {
      this.raceTime += dt;
      let rivalsFinished = 0;

      for (const r of this.rivals) {
        const cp = this.city.raceRoute[r.cpIndex];
        if (!cp) { rivalsFinished++; continue; }
        const dx = cp.x - r.mesh.position.x;
        const dz = cp.z - r.mesh.position.z;
        const d = Math.hypot(dx, dz);
        const angle = Math.atan2(dx, dz);
        r.mesh.rotation.y = angle;
        r.mesh.position.x += Math.sin(angle) * r.speed * dt;
        r.mesh.position.z += Math.cos(angle) * r.speed * dt;
        if (r.mesh.userData.wheels) {
          r.mesh.userData.wheels.forEach((w) => { if (w.userData.spin) w.userData.spin.rotation.x += r.speed * dt * 2.0; });
        }
        if (d < 10) r.cpIndex++;
      }

      const dist = Math.hypot(activeEntity.position.x - target.x, activeEntity.position.z - target.z);
      const hitRadius = playerVehicle && playerVehicle.spec.isAircraft ? 22 : 14;
      if (dist < hitRadius) {
        this.checkpointIndex++;
        if (this.checkpointIndex >= this.city.raceRoute.length) {
          const place = 1 + rivalsFinished;
          const time = this.raceTime;
          this.stop();
          callbacks.onRaceComplete(place, time);
          return null;
        } else {
          callbacks.onCheckpoint(this.checkpointIndex, this.city.raceRoute.length - 1);
          this._updateBeacon();
        }
      }

      return {
        type: 'RACE',
        title: `Dhaka Street Race (${this.checkpointIndex}/${this.city.raceRoute.length - 1})`,
        desc: `Place: ${1 + rivalsFinished} / 4`,
        timer: `${this.raceTime.toFixed(1)}s`,
      };
    }

    return null;
  }
}
