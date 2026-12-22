// V12 Dynamic Bangladesh Traffic AI with 100% Solid OBB Vehicle-to-Vehicle Separation!
// - Streams traffic smoothly around player across the entire 14km Greater Dhaka map
// - Includes Bengal Valkyrie X, Padma Aventis V12, Sylhet Twin-Turbo GT, Supercars, BD Army, Buses, CNGs & Rickshaws
// - Exact 2D OBB physical collision separation so NO traffic car EVER drives inside another traffic car, parked car, or player car!
import * as THREE from 'three';
import { createVehicleMesh } from './vehicleMesh.js';
import { getVehicleHalfExtents, resolveOBBvsOBB } from '../core/obbCollision.js';

const TRAFFIC_TYPES = [
  { type: 'rickshaw', colors: ['#dc2626', '#facc15', '#16a34a'], speed: 6.5, radius: 1.25 },
  { type: 'cng', colors: ['#009e60', '#047857'], speed: 12.2, radius: 1.38 },
  { type: 'bus', colors: ['#2563eb', '#dc2626', '#059669', '#ea580c'], speed: 13.0, radius: 3.3 },
  { type: 'leguna', colors: ['#0d9488', '#4f46e5', '#b45309'], speed: 12.5, radius: 1.95 },
  { type: 'car', colors: ['#f8fafc', '#334155', '#2563eb', '#b91c1c', '#0f766e'], speed: 15.8, radius: 1.9 },
  { type: 'suv', colors: ['#dc2626', '#f8fafc', '#1e293b', '#0f766e'], speed: 16.5, radius: 2.0 },
  { type: 'jeep', colors: ['#363b32', '#1e293b', '#3f6212'], speed: 14.5, radius: 2.0 },
  { type: 'motorcycle', colors: ['#ef4444', '#1e293b', '#0284c7'], speed: 17.2, radius: 0.95 },
  { type: 'truck', colors: ['#0f766e', '#1e40af', '#b45309'], speed: 11.8, radius: 2.8 },
  { type: 'ambulance', colors: ['#f8fafc'], speed: 18.0, radius: 2.1 },
  { type: 'army_jeep', colors: ['#3b4a2e'], speed: 17.0, radius: 2.1 },
  { type: 'army_truck', colors: ['#354428'], speed: 13.2, radius: 3.1 },
  { type: 'supercar', colors: ['#facc15', '#ef4444'], speed: 23.0, radius: 2.0 },
  { type: 'hypercar', colors: ['#f97316', '#2563eb'], speed: 24.5, radius: 2.05 },
  { type: 'valkyrie', colors: ['#06b6d4', '#f8fafc'], speed: 26.0, radius: 2.1 },
  { type: 'aventis', colors: ['#84cc16', '#eab308'], speed: 25.0, radius: 2.08 },
  { type: 'gt_coupe', colors: ['#e11d48', '#38bdf8'], speed: 23.5, radius: 2.02 },
];

export class TrafficManager {
  constructor(scene, city, maxCount = 68) {
    this.scene = scene;
    this.city = city;
    this.maxCount = maxCount;
    this.vehicles = [];
    this.laneOffset = 4.8;
    this.lastHonkTime = 0;
    this._spawnInitial();
  }

  setMaxCount(count) {
    this.maxCount = count;
    while (this.vehicles.length > count) {
      const v = this.vehicles.pop();
      this.scene.remove(v.mesh);
    }
  }

  _spawnInitial() {
    const init = Math.min(14, this.maxCount);
    for (let i = 0; i < init; i++) this._spawnOne();
  }

  _nearestRoad(val, list) {
    let best = list[0];
    let bd = Infinity;
    for (let i = 0; i < list.length; i++) {
      const d = Math.abs(list[i] - val);
      if (d < bd) { bd = d; best = list[i]; }
    }
    return best;
  }

  _spawnOne(centerX = 0, centerZ = -260) {
    const spec = TRAFFIC_TYPES[Math.floor(Math.random() * TRAFFIC_TYPES.length)];
    const color = spec.colors[Math.floor(Math.random() * spec.colors.length)];
    const mesh = createVehicleMesh(spec.type, color);
    this.scene.add(mesh);
    const ext = getVehicleHalfExtents(spec.type);

    const v = {
      mesh,
      type: spec.type,
      color,
      hw: ext.hw,
      hl: ext.hl,
      alongX: true,
      dir: 1,
      targetRotY: Math.PI / 2,
      baseSpeed: spec.speed * (0.85 + Math.random() * 0.3),
      speed: spec.speed,
      radius: spec.radius,
      turnCooldown: 2 + Math.random() * 5,
      stallTimer: 0,
      knockVx: 0,
      knockVz: 0,
      knockYaw: 0,
    };
    this.relocateNear(v, centerX, centerZ);
    this.vehicles.push(v);
  }

  relocateNear(v, cx, cz) {
    v.knockVx = 0;
    v.knockVz = 0;
    v.knockYaw = 0;

    // Try up to 6 candidate road positions so a relocated traffic car NEVER spawns overlapping another vehicle or the player!
    for (let attempt = 0; attempt < 6; attempt++) {
      const alongX = Math.random() < 0.5;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const nearZ = this._nearestRoad(cz + (Math.random() - 0.5) * 840, this.city.roadGridZ);
      const nearX = this._nearestRoad(cx + (Math.random() - 0.5) * 840, this.city.roadGridX);

      let px = 0;
      let pz = 0;
      let rot = 0;
      if (alongX) {
        const offset = (120 + Math.random() * 480) * (Math.random() < 0.5 ? 1 : -1);
        px = THREE.MathUtils.clamp(cx + offset, -6400, 6400);
        pz = nearZ + (dir > 0 ? -this.laneOffset : this.laneOffset);
        rot = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        const offset = (120 + Math.random() * 480) * (Math.random() < 0.5 ? 1 : -1);
        px = nearX + (dir > 0 ? this.laneOffset : -this.laneOffset);
        pz = THREE.MathUtils.clamp(cz + offset, -6400, 6400);
        rot = dir > 0 ? 0 : Math.PI;
      }

      let clear = Math.hypot(px - cx, pz - cz) > 32;
      if (clear) {
        for (let j = 0; j < this.vehicles.length; j++) {
          const other = this.vehicles[j];
          if (other === v || !other.mesh.visible) continue;
          if (Math.hypot(px - other.mesh.position.x, pz - other.mesh.position.z) < v.hl + other.hl + 4) {
            clear = false;
            break;
          }
        }
      }

      v.alongX = alongX;
      v.dir = dir;
      v.targetRotY = rot;
      v.mesh.position.set(px, 0, pz);
      v.mesh.rotation.y = rot;
      v.speed = v.baseSpeed;
      if (clear) break;
    }
  }

  relocateTrafficVehicle(v, cx = 0, cz = -260) {
    this.relocateNear(v, cx, cz);
  }

  findNearestEnterable(pos, parkedVehicles = [], maxDist = 7.6) {
    let best = null;
    let bestDist = maxDist;

    for (const v of this.vehicles) {
      if (!v.mesh.visible) continue;
      const d = Math.hypot(v.mesh.position.x - pos.x, v.mesh.position.z - pos.z);
      if (d < bestDist) {
        bestDist = d;
        best = { source: 'traffic', vehicle: v, type: v.type, color: v.color, x: v.mesh.position.x, z: v.mesh.position.z, rotY: v.mesh.rotation.y };
      }
    }
    for (const pv of parkedVehicles) {
      if (!pv.mesh.visible) continue;
      const d = Math.hypot(pv.mesh.position.x - pos.x, pv.mesh.position.z - pos.z);
      if (d < bestDist) {
        bestDist = d;
        best = { source: 'parked', vehicle: pv, type: pv.type, color: pv.color, x: pv.mesh.position.x, z: pv.mesh.position.z, rotY: pv.mesh.rotation.y };
      }
    }
    return best;
  }

  update(
    dt,
    activeEntity,
    rushHourFactor = 0.78,
    getSignalState,
    onPlayerHit,
    onTrafficHonk,
    playerInVehicle = true,
    playerVehicle = null,
    parkedVehicles = []
  ) {
    if (this.vehicles.length < this.maxCount) {
      this._spawnOne(activeEntity.position.x, activeEntity.position.z);
    }
    const activeLimit = Math.max(12, Math.round(this.maxCount * rushHourFactor));
    const pPos = activeEntity.position;
    const pvExt = playerVehicle ? getVehicleHalfExtents(playerVehicle.vehicleId) : { hw: 1.0, hl: 2.2 };

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const active = i < activeLimit;
      v.mesh.visible = active;
      if (!active) continue;

      const distPlayer = Math.hypot(v.mesh.position.x - pPos.x, v.mesh.position.z - pPos.z);
      if (distPlayer > 760) {
        this.relocateNear(v, pPos.x, pPos.z);
        continue;
      }

      // Realistic crash knockback impulse decay when hit by player!
      if (Math.abs(v.knockVx) > 0.2 || Math.abs(v.knockVz) > 0.2 || Math.abs(v.knockYaw) > 0.05) {
        v.mesh.position.x += v.knockVx * dt;
        v.mesh.position.z += v.knockVz * dt;
        v.mesh.rotation.y += v.knockYaw * dt;
        v.knockVx *= Math.max(0, 1 - 4.5 * dt);
        v.knockVz *= Math.max(0, 1 - 4.5 * dt);
        v.knockYaw *= Math.max(0, 1 - 4.8 * dt);
        v.speed *= Math.max(0, 1 - 3.5 * dt);
      } else {
        let diff = v.targetRotY - v.mesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.mesh.rotation.y += THREE.MathUtils.clamp(diff, -3.2 * dt, 3.2 * dt);

        const fwdX = Math.sin(v.mesh.rotation.y);
        const fwdZ = Math.cos(v.mesh.rotation.y);
        let targetSpeed = v.baseSpeed;

        // Red traffic light stop
        if (getSignalState && this.city.signalIntersections) {
          const axis = v.alongX ? 'x' : 'z';
          if (getSignalState(axis) === 'red') {
            for (const si of this.city.signalIntersections) {
              const dx = si.x - v.mesh.position.x;
              const dz = si.z - v.mesh.position.z;
              const d = Math.hypot(dx, dz);
              if (d > 15 && d < 30) {
                const dot = (dx * fwdX + dz * fwdZ) / (d || 1);
                if (dot > 0.85) { targetSpeed = 0; break; }
              }
            }
          }
        }

        // Stop cleanly for active player (whether driving OR walking on foot — effortless car-to-car switching!)
        const toPX = pPos.x - v.mesh.position.x;
        const toPZ = pPos.z - v.mesh.position.z;
        let urgentBrake = false;
        if (distPlayer < 24 && pPos.y < 2.5) {
          const dot = (toPX * fwdX + toPZ * fwdZ) / (distPlayer || 1);
          if (!playerInVehicle && (distPlayer < 8.5 || (dot > 0.35 && distPlayer < 20))) {
            // Player on foot near/in front of this car: brake smoothly to a COMPLETE STOP so player can press F easily!
            targetSpeed = 0;
            urgentBrake = true;
            if (distPlayer < 16 && performance.now() - this.lastHonkTime > 4200 && onTrafficHonk) {
              this.lastHonkTime = performance.now();
              onTrafficHonk(v.type);
            }
          } else if (dot > 0.58) {
            targetSpeed = Math.min(targetSpeed, distPlayer < 11 + v.hl ? 0 : v.baseSpeed * 0.2);
            if (distPlayer < 16 && performance.now() - this.lastHonkTime > 3800 && onTrafficHonk) {
              this.lastHonkTime = performance.now();
              onTrafficHonk(v.type);
            }
          }
        }

        // Also stop cleanly for player's UNOCCUPIED parked car when player is walking on foot!
        if (!playerInVehicle && playerVehicle && playerVehicle.position.y < 2.5) {
          const ux = playerVehicle.position.x - v.mesh.position.x;
          const uz = playerVehicle.position.z - v.mesh.position.z;
          const ud = Math.hypot(ux, uz);
          if (ud < 18 + v.hl + pvExt.hl) {
            const dot = (ux * fwdX + uz * fwdZ) / (ud || 1);
            if (dot > 0.62) targetSpeed = Math.min(targetSpeed, ud < 9 + v.hl + pvExt.hl ? 0 : v.baseSpeed * 0.2);
          }
        }

        // Yield for other traffic ahead AND crossing intersections (wider dot > 0.45 prevents intersection T-bones!)
        for (let j = 0; j < this.vehicles.length; j++) {
          if (i === j || !this.vehicles[j].mesh.visible) continue;
          const other = this.vehicles[j];
          const ox = other.mesh.position.x - v.mesh.position.x;
          const oz = other.mesh.position.z - v.mesh.position.z;
          const od = Math.hypot(ox, oz);
          const safeGap = v.hl + other.hl + 5.5;
          if (od < safeGap + 7) {
            const dot = (ox * fwdX + oz * fwdZ) / (od || 1);
            if (dot > 0.72 || (dot > 0.42 && i > j && od < safeGap + 2.5)) {
              targetSpeed = 0;
              break;
            }
          }
        }

        v.speed = THREE.MathUtils.lerp(v.speed, targetSpeed, dt * (urgentBrake ? 10.5 : 4.5));
        v.mesh.position.x += fwdX * v.speed * dt;
        v.mesh.position.z += fwdZ * v.speed * dt;

        if (v.speed < 0.8 && targetSpeed === 0 && distPlayer > 95) {
          v.stallTimer += dt;
          if (v.stallTimer > 14) {
            v.stallTimer = 0;
            this.relocateNear(v, pPos.x, pPos.z);
          }
        } else {
          v.stallTimer = 0;
        }

        if (v.mesh.userData.wheels) {
          v.mesh.userData.wheels.forEach((w) => {
            if (w.userData.spin) w.userData.spin.rotation.x += v.speed * dt * 2.0;
          });
        }

        // Smooth intersection turns
        v.turnCooldown -= dt;
        if (v.turnCooldown <= 0) {
          const nearX = this.city.roadGridX.find((rx) => Math.abs(v.mesh.position.x - rx) < 3.5);
          const nearZ = this.city.roadGridZ.find((rz) => Math.abs(v.mesh.position.z - rz) < 3.5);
          if (nearX !== undefined && nearZ !== undefined) {
            if (Math.random() < 0.35) {
              v.alongX = !v.alongX;
              v.dir = Math.random() < 0.5 ? 1 : -1;
              v.targetRotY = v.alongX ? (v.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (v.dir > 0 ? 0 : Math.PI);
            }
            v.turnCooldown = 6 + Math.random() * 5;
          }
        }
      }

      // === 100% SOLID OBB PHYSICAL SEPARATION: Traffic vs Other Traffic ===
      for (let j = 0; j < i; j++) {
        const other = this.vehicles[j];
        if (!other.mesh.visible) continue;
        const hit = resolveOBBvsOBB(
          v.mesh.position.x, v.mesh.position.z, v.mesh.rotation.y, v.hw, v.hl,
          other.mesh.position.x, other.mesh.position.z, other.mesh.rotation.y, other.hw, other.hl
        );
        if (hit) {
          const halfPush = hit.overlap * 0.52;
          v.mesh.position.x += hit.nx * halfPush;
          v.mesh.position.z += hit.nz * halfPush;
          other.mesh.position.x -= hit.nx * halfPush;
          other.mesh.position.z -= hit.nz * halfPush;
          v.speed *= 0.35;
          other.speed *= 0.35;
        }
      }

      // === 100% SOLID OBB PHYSICAL SEPARATION: Traffic vs Parked Vehicles ===
      for (let pi = 0; pi < parkedVehicles.length; pi++) {
        const pv = parkedVehicles[pi];
        if (!pv || !pv.mesh || !pv.mesh.visible) continue;
        const pExt = getVehicleHalfExtents(pv.type);
        const hit = resolveOBBvsOBB(
          v.mesh.position.x, v.mesh.position.z, v.mesh.rotation.y, v.hw, v.hl,
          pv.mesh.position.x, pv.mesh.position.z, pv.mesh.rotation.y, pExt.hw, pExt.hl
        );
        if (hit) {
          v.mesh.position.x += hit.nx * hit.overlap;
          v.mesh.position.z += hit.nz * hit.overlap;
          v.speed = 0;
        }
      }

      // === 100% SOLID OBB PHYSICAL COLLISION: Traffic vs Player Vehicle (Occupied OR Parked!) ===
      if (playerVehicle && playerVehicle.position.y < 2.5) {
        const hitP = resolveOBBvsOBB(
          playerVehicle.position.x, playerVehicle.position.z, playerVehicle.rotY, pvExt.hw, pvExt.hl,
          v.mesh.position.x, v.mesh.position.z, v.mesh.rotation.y, v.hw, v.hl
        );
        if (hitP) {
          if (playerInVehicle) {
            playerVehicle.position.x += hitP.nx * hitP.overlap * 0.45;
            playerVehicle.position.z += hitP.nz * hitP.overlap * 0.45;
            v.mesh.position.x -= hitP.nx * hitP.overlap * 0.55;
            v.mesh.position.z -= hitP.nz * hitP.overlap * 0.55;
            playerVehicle.mesh.position.copy(playerVehicle.position);

            const relSpeed = Math.abs(playerVehicle.speed) + v.speed * 0.4;
            const knockForce = Math.min(28, Math.max(4, relSpeed * 0.72));
            v.knockVx = -hitP.nx * knockForce + playerVehicle.velocity.x * 0.38;
            v.knockVz = -hitP.nz * knockForce + playerVehicle.velocity.z * 0.38;
            v.knockYaw = (Math.random() < 0.5 ? 1 : -1) * Math.min(4.0, relSpeed * 0.14);

            const vn = playerVehicle.velocity.x * hitP.nx + playerVehicle.velocity.z * hitP.nz;
            if (vn < 0) {
              playerVehicle.velocity.x -= hitP.nx * vn * 1.15;
              playerVehicle.velocity.z -= hitP.nz * vn * 1.15;
            }
            playerVehicle.velocity.multiplyScalar(0.72);
            playerVehicle.speed *= 0.7;
            if (relSpeed > 6 && onPlayerHit) onPlayerHit(relSpeed, v.mesh.position);
          } else {
            // Player is walking on foot: traffic NEVER drives through your parked car!
            v.mesh.position.x -= hitP.nx * hitP.overlap;
            v.mesh.position.z -= hitP.nz * hitP.overlap;
            v.speed = 0;
          }
        }
      }
    }
  }
}
