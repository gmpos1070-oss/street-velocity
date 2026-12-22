// V5 GTA / Vice City–Style Police System — NEVER triggered by 1-2 minor accidents or normal speeding!
// Only responds to vehicle theft/hijacking, ramming police, or sustained reckless multi-crash sprees.
import * as THREE from 'three';
import { createVehicleMesh } from './vehicleMesh.js';

export class PoliceSystem {
  constructor(scene) {
    this.scene = scene;
    this.wantedStars = 0;
    this.heat = 0;
    this.recentSevereCrashes = 0;
    this.crashDecayTimer = 0;
    this.escapeTimer = 0;
    this.bustTimer = 0;
    this.units = [];
    this.sirenBlink = 0;

    for (let i = 0; i < 3; i++) {
      const mesh = createVehicleMesh('police', '#f8fafc', { isPolice: true });
      mesh.visible = false;
      this.scene.add(mesh);
      this.units.push({ mesh, active: false, speed: 0, radius: 2.0 });
    }

    // V18 3D Bangladesh Police Officer who exits cruiser & walks up to arrest the player!
    this.officer = new THREE.Group();
    const uniMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72 });
    const pantMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb87e58, roughness: 0.55 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.65 });
    const oLegs = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.18), pantMat);
    oLegs.position.y = 0.39;
    const oTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.36, 6, 10), uniMat);
    oTorso.scale.set(1.06, 1, 0.68);
    oTorso.position.y = 1.08;
    const oHead = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), skinMat);
    oHead.position.y = 1.56;
    const oCap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.12, 0.08, 12), capMat);
    oCap.position.y = 1.65;
    this.officer.add(oLegs, oTorso, oHead, oCap);
    this.officer.visible = false;
    this.scene.add(this.officer);
  }

  // Called for traffic accidents: 1-5 minor/medium crashes DO NOT trigger police! Only 6+ severe crashes trigger 1 star.
  reportTrafficCrash(severity) {
    if (severity < 20) return; // Normal bumps & minor accidents never count!
    this.recentSevereCrashes++;
    this.crashDecayTimer = 20; // Resets if player drives calmly for 20s
    if (this.recentSevereCrashes >= 6) {
      this.addHeat(20);
      this.recentSevereCrashes = 3;
    }
  }

  // Called for direct GTA-style offenses (hijacking traffic car, stealing police car, mission trigger)
  addHeat(amount) {
    this.heat = Math.min(100, this.heat + amount);
    this.escapeTimer = 0;
    const stars = Math.min(5, Math.floor(this.heat / 20));
    if (stars > this.wantedStars) this.wantedStars = stars;
  }

  clear() {
    this.wantedStars = 0;
    this.heat = 0;
    this.recentSevereCrashes = 0;
    this.escapeTimer = 0;
    this.bustTimer = 0;
    this.units.forEach((u) => { u.active = false; u.mesh.visible = false; });
    if (this.officer) this.officer.visible = false;
  }

  update(dt, targetEntity, speedKmh, onBusted) {
    this.sirenBlink += dt * 11;

    // Decay accidental crash counter when driving normally
    if (this.crashDecayTimer > 0) {
      this.crashDecayTimer -= dt;
      if (this.crashDecayTimer <= 0) this.recentSevereCrashes = 0;
    }

    // NO automatic wanted stars for speeding!
    if (this.wantedStars === 0) {
      this.heat = Math.max(0, this.heat - dt * 3.5);
      return { stars: 0, proximity: 0, bustProgress: 0 };
    }

    const needed = Math.min(3, Math.max(1, Math.ceil(this.wantedStars / 2)));
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (i < needed && !u.active) {
        u.active = true;
        u.mesh.visible = true;
        const ang = Math.random() * Math.PI * 2;
        u.mesh.position.set(
          THREE.MathUtils.clamp(targetEntity.position.x + Math.cos(ang) * 115, -4400, 4400),
          0,
          THREE.MathUtils.clamp(targetEntity.position.z + Math.sin(ang) * 115, -4400, 4400)
        );
      } else if (i >= needed && u.active) {
        u.active = false;
        u.mesh.visible = false;
      }
    }

    let closest = 999;
    let closestUnit = null;
    for (const u of this.units) {
      if (!u.active) continue;
      const dx = targetEntity.position.x - u.mesh.position.x;
      const dz = targetEntity.position.z - u.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < closest) { closest = dist; closestUnit = u; }

      // Re-position far-behind police unit ahead of fleeing player across the huge 10x map
      if (dist > 340) {
        const ang = Math.random() * Math.PI * 2;
        u.mesh.position.set(
          THREE.MathUtils.clamp(targetEntity.position.x + Math.cos(ang) * 165, -4400, 4400),
          0,
          THREE.MathUtils.clamp(targetEntity.position.z + Math.sin(ang) * 165, -4400, 4400)
        );
        continue;
      }

      const targetAngle = Math.atan2(dx, dz);
      let diff = targetAngle - u.mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      u.mesh.rotation.y += THREE.MathUtils.clamp(diff, -2.6 * dt, 2.6 * dt);

      const chaseSpeed = 20 + this.wantedStars * 2.8;
      u.speed = THREE.MathUtils.lerp(u.speed, dist > 6 ? chaseSpeed : 4, dt * 3);
      u.mesh.position.x += Math.sin(u.mesh.rotation.y) * u.speed * dt;
      u.mesh.position.z += Math.cos(u.mesh.rotation.y) * u.speed * dt;

      if (u.mesh.userData.wheels) {
        u.mesh.userData.wheels.forEach((w) => { if (w.userData.spin) w.userData.spin.rotation.x += u.speed * dt * 2.0; });
      }

      const red = u.mesh.userData.sirenRed;
      const blue = u.mesh.userData.sirenBlue;
      if (red && blue) {
        const flip = Math.sin(this.sirenBlink) > 0;
        red.material.color.setHex(flip ? 0xff2222 : 0x450a0a);
        blue.material.color.setHex(flip ? 0x172554 : 0x3b82f6);
      }

      if (dist < 3.7 && targetEntity.velocity) {
        const nx = dx / (dist || 1);
        const nz = dz / (dist || 1);
        targetEntity.position.x += nx * 0.55;
        targetEntity.position.z += nz * 0.55;
        targetEntity.velocity.multiplyScalar(0.75);
      }
    }

    if (closest < 14 && speedKmh < 18 && closestUnit) {
      // Police Officer steps out of closest cruiser and approaches player to make the arrest!
      if (this.officer) {
        if (!this.officer.visible) {
          this.officer.visible = true;
          this.officer.position.set(closestUnit.mesh.position.x + 1.8, 0, closestUnit.mesh.position.z);
        }
        const odx = targetEntity.position.x - this.officer.position.x;
        const odz = targetEntity.position.z - this.officer.position.z;
        const od = Math.hypot(odx, odz) || 1;
        this.officer.rotation.y = Math.atan2(odx, odz);
        if (od > 1.8) {
          this.officer.position.x += (odx / od) * 4.5 * dt;
          this.officer.position.z += (odz / od) * 4.5 * dt;
        }
      }
      this.bustTimer += dt;
      if (this.bustTimer >= 4.2) {
        const starsAtBust = this.wantedStars;
        const fine = Math.min(1200, starsAtBust * 180);
        this.clear();
        // GTA-style graduated response:
        // 1-2 stars = Ticket fine only (keep driving/playing, NO jail!)
        // 3+ stars = Serious offense -> Arrest & Jail Cell
        if (onBusted) onBusted(fine, starsAtBust >= 3);
        return { stars: 0, proximity: 0, bustProgress: 0 };
      }
    } else {
      if (this.officer) this.officer.visible = false;
      this.bustTimer = Math.max(0, this.bustTimer - dt * 1.4);
    }

    if (closest > 135) {
      this.escapeTimer += dt;
      if (this.escapeTimer >= 9) {
        this.clear();
        return { stars: 0, proximity: 0, escaped: true };
      }
    } else {
      this.escapeTimer = Math.max(0, this.escapeTimer - dt * 0.5);
    }

    return {
      stars: this.wantedStars,
      proximity: THREE.MathUtils.clamp(1 - closest / 120, 0, 1),
      bustProgress: this.bustTimer / 4.2,
    };
  }
}
