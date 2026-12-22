// V11 Player Vehicle & High-Altitude Aviation Engine —
// - Smooth Multi-Gear High-Speed Supercar/Hypercar Pull (585+ KM/H w/ Nitro) & 14x Anti-Tunneling Collision
// - 950m High-Altitude SkyJet & 650m Helicopter Flight (soars effortlessly above all Dhaka skyscrapers & cloud decks!)
// - Live Flight-Sim Dual Glass Cockpit Avionics (PFD Artificial Horizon, Speed/Alt Tapes, Radar MFD, HUD Combiner, Yoke + Throttle!)
import * as THREE from 'three';
import { VEHICLES } from '../data/vehicles.js';
import { createVehicleMesh } from './vehicleMesh.js';
import { getVehicleHalfExtents, resolveOBBvsOBB } from '../core/obbCollision.js';

export class PlayerVehicle {
  constructor(scene, city, vehicleId = 'car', color = '#f1f5f9') {
    this.scene = scene;
    this.city = city;
    this.vehicleId = vehicleId;
    this.spec = VEHICLES[vehicleId] || VEHICLES.car;

    this.position = new THREE.Vector3(city.spawn.x, 0, city.spawn.z);
    this.rotY = city.spawn.rotY;
    this.velocity = new THREE.Vector3();
    this.speed = 0;
    this.angularVel = 0;

    this.smoothSteer = 0;
    this.smoothThrottle = 0;
    this.pitch = 0;
    this.roll = 0;
    this.suspY = 0;
    this.suspVel = 0;
    this.lastBreakerTime = 0;
    this.blinkPhase = 0;

    this.fuel = 100;
    this.nitro = 100;
    this.nitroActive = false;
    this.headlightsOverride = null;
    this.damage = 0;
    this.drifting = false;
    this.shake = 0;
    this.lastHitTime = 0;
    this.rotorSpeed = 0;
    this.vertVel = 0;

    this.mesh = null;
    this.setVehicle(vehicleId, color);
  }

  setVehicle(vehicleId, color) {
    this.vehicleId = vehicleId;
    this.spec = VEHICLES[vehicleId] || VEHICLES.car;
    if (this.mesh) this.scene.remove(this.mesh);
    this.mesh = createVehicleMesh(vehicleId, color || this.spec.defaultColor, { isPlayer: true });
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotY;
    this.scene.add(this.mesh);
  }

  setColor(color) {
    if (this.mesh && this.mesh.userData.paintMat) {
      this.mesh.userData.paintMat.color.set(color);
    }
  }

  respawn() {
    this.position.set(this.city.spawn.x, 0, this.city.spawn.z);
    this.rotY = this.city.spawn.rotY;
    this.velocity.set(0, 0, 0);
    this.speed = 0;
    this.vertVel = 0;
    this.pitch = 0;
    this.roll = 0;
    this.angularVel = 0;
    this.smoothSteer = 0;
    this.smoothThrottle = 0;
  }

  getRadius() {
    const d = this.spec.dimensions;
    return Math.max(d.width, d.length) * 0.44;
  }

  _updateCarClusterDisplay() {
    const cc = this.mesh && this.mesh.userData.carCluster;
    const cg = this.mesh && this.mesh.userData.cockpitGroup;
    if (!cc || !cg || !cg.visible) return;
    const now = performance.now();
    if (now - cc.lastDraw < 75) return;
    cc.lastDraw = now;

    const ctx = cc.ctx;
    const kmh = this.getSpeedKmh();
    ctx.fillStyle = '#07131f';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 250, 90);

    // RPM / Speed progress bar along top
    const pct = Math.min(1, kmh / Math.max(120, this.spec.physics.maxSpeed * 3.8));
    ctx.fillStyle = '#112236';
    ctx.fillRect(14, 12, 228, 12);
    ctx.fillStyle = this.nitroActive ? '#38bdf8' : pct > 0.82 ? '#ef4444' : '#19d48b';
    ctx.fillRect(14, 12, Math.round(228 * pct), 12);

    // Digital Speed & Gear
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px Outfit, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(kmh), 112, 68);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px Outfit, Arial, sans-serif';
    ctx.fillText('KM/H', 112, 85);

    const gear = this.nitroActive
      ? 'NOS'
      : this.speed < -0.5 ? 'R' : kmh < 2 ? 'N' : String(Math.min(7, 1 + Math.floor(kmh / 68)));
    ctx.fillStyle = this.nitroActive ? '#38bdf8' : '#facc15';
    ctx.font = 'bold 26px Outfit, Arial, sans-serif';
    ctx.fillText(gear, 212, 58);

    ctx.fillStyle = this.fuel < 25 ? '#ef4444' : '#22c55e';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`F:${Math.round(this.fuel)}%`, 42, 60);

    cc.tex.needsUpdate = true;
  }

  _updateAviationDisplays(throttlePct = 0, gearDown = false) {
    const av = this.mesh && this.mesh.userData.avionics;
    const cg = this.mesh && this.mesh.userData.cockpitGroup;
    if (!av || !cg || !cg.visible) return;
    const now = performance.now();
    if (now - av.lastDraw < 50) return; // Smooth 20Hz glass-cockpit avionics refresh
    av.lastDraw = now;

    const kmh = this.getSpeedKmh();
    const altM = Math.max(0, Math.round(this.position.y));
    const vsi = Math.round(this.vertVel);
    const hdgDeg = ((Math.round((this.rotY * 180) / Math.PI) % 360) + 360) % 360;

    // 1. DUAL GLASS COCKPIT MFD (Left: Primary Flight Display PFD | Right: Nav Radar & Twin Engine Telemetry)
    const ctx = av.mfdCtx;
    ctx.fillStyle = '#050c16';
    ctx.fillRect(0, 0, 512, 256);

    // --- LEFT PFD (x: 8..248, y: 8..248) ---
    ctx.save();
    ctx.beginPath();
    ctx.rect(10, 10, 236, 236);
    ctx.clip();

    const pfdCx = 128;
    const pfdCy = 128;
    ctx.save();
    ctx.translate(pfdCx, pfdCy);
    // Note: PlaneGeometry has rotation.y = Math.PI facing pilot, so screen +X is right; tilt opposite to roll!
    ctx.rotate(this.roll * 1.05);
    const pitchPx = -this.pitch * 260; // Positive pitch (nose down) shifts horizon UP; negative pitch (climb) shifts horizon DOWN!

    // Sky Blue & Earth Terracotta split
    ctx.fillStyle = '#0f62ac';
    ctx.fillRect(-220, -260 + pitchPx, 440, 260);
    ctx.fillStyle = '#6b3e1e';
    ctx.fillRect(-220, pitchPx, 440, 260);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-220, pitchPx);
    ctx.lineTo(220, pitchPx);
    ctx.stroke();

    // Pitch Ladder (+20, +10, -10, -20 deg)
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.lineWidth = 1.8;
    [-20, -10, 10, 20].forEach((deg) => {
      const py = pitchPx - deg * 2.6;
      const hw = Math.abs(deg) === 20 ? 34 : 24;
      ctx.beginPath();
      ctx.moveTo(-hw, py);
      ctx.lineTo(-8, py);
      ctx.moveTo(8, py);
      ctx.lineTo(hw, py);
      ctx.stroke();
      ctx.fillText(String(Math.abs(deg)), hw + 4, py + 4);
    });
    ctx.restore();

    // Fixed Yellow Aircraft Reference W-Symbol
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pfdCx - 38, pfdCy);
    ctx.lineTo(pfdCx - 14, pfdCy);
    ctx.lineTo(pfdCx - 8, pfdCy + 7);
    ctx.moveTo(pfdCx + 38, pfdCy);
    ctx.lineTo(pfdCx + 14, pfdCy);
    ctx.lineTo(pfdCx + 8, pfdCy + 7);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(pfdCx - 3, pfdCy - 3, 6, 6);

    // Left Airspeed Tape & Right Altitude Tape overlays
    ctx.fillStyle = 'rgba(5, 14, 26, 0.82)';
    ctx.fillRect(10, 24, 54, 208);
    ctx.fillRect(190, 24, 56, 208);

    ctx.fillStyle = '#19d48b';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SPD', 16, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px monospace';
    ctx.fillText(String(kmh), 16, 134);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(this.nitroActive ? 'AFTBRN' : 'KM/H', 16, 150);

    ctx.fillStyle = '#19d48b';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('ALT', 196, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px monospace';
    ctx.fillText(`${altM}m`, 194, 134);
    ctx.fillStyle = vsi >= 0 ? '#4ade80' : '#fbbf24';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`VS ${vsi >= 0 ? '+' : ''}${vsi}`, 194, 154);

    ctx.restore();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 236, 236);

    // --- RIGHT MFD: NAVIGATION COMPASS RADAR & TWIN ENGINE TELEMETRY (x: 264..502) ---
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(264, 10, 238, 236);

    const ndCx = 383;
    const ndCy = 112;
    ctx.strokeStyle = 'rgba(25, 212, 139, 0.35)';
    ctx.lineWidth = 1.5;
    [34, 68].forEach((rr) => {
      ctx.beginPath();
      ctx.arc(ndCx, ndCy, rr, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Cardinal Compass Ticks rotating around aircraft
    ctx.save();
    ctx.translate(ndCx, ndCy);
    ctx.rotate(this.rotY);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px Outfit, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -54);
    ctx.fillText('S', 0, 62);
    ctx.fillText('E', 58, 4);
    ctx.fillText('W', -58, 4);
    ctx.restore();

    // Center Aircraft Symbol on ND
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(ndCx, ndCy - 9);
    ctx.lineTo(ndCx + 7, ndCy + 7);
    ctx.lineTo(ndCx, ndCy + 3);
    ctx.lineTo(ndCx - 7, ndCy + 7);
    ctx.closePath();
    ctx.fill();

    // Heading Box at top of ND
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ndCx - 38, 14, 76, 22);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(ndCx - 38, 14, 76, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`HDG ${String(hdgDeg).padStart(3, '0')}°`, ndCx, 29);

    // Bottom Engine Thrust / Fuel / Gear Bar
    const n1 = Math.min(108, Math.round(28 + throttlePct * 68 + (this.nitroActive ? 14 : 0)));
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`ENG N1: ${n1}%`, 276, 204);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(276, 210, 110, 10);
    ctx.fillStyle = this.nitroActive ? '#38bdf8' : '#19d48b';
    ctx.fillRect(276, 210, Math.round(110 * Math.min(1, n1 / 105)), 10);

    ctx.fillStyle = this.fuel < 25 ? '#ef4444' : '#4ade80';
    ctx.fillText(`FUEL: ${Math.round(this.fuel)}%`, 276, 236);

    ctx.textAlign = 'right';
    ctx.fillStyle = gearDown ? '#facc15' : '#38bdf8';
    ctx.fillText(gearDown ? 'GEAR: DN' : 'GEAR: UP', 492, 236);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(this.spec.isAirplane ? 'SKYJET' : 'CHOPPER', 492, 204);

    av.mfdTex.needsUpdate = true;

    // 2. TRANSLUCENT GREEN HEAD-UP DISPLAY (HUD) COMBINER GLASS
    const hctx = av.hudCtx;
    hctx.clearRect(0, 0, 384, 256);
    hctx.strokeStyle = '#22ff99';
    hctx.fillStyle = '#22ff99';
    hctx.lineWidth = 2.2;

    const hCx = 192;
    const hCy = 128;
    hctx.save();
    hctx.translate(hCx, hCy);
    hctx.rotate(this.roll);
    const hPitch = -this.pitch * 220;
    hctx.beginPath();
    hctx.moveTo(-110, hPitch);
    hctx.lineTo(-26, hPitch);
    hctx.moveTo(26, hPitch);
    hctx.lineTo(110, hPitch);
    hctx.stroke();

    [-10, 10].forEach((d) => {
      const py = hPitch - d * 2.8;
      hctx.beginPath();
      hctx.moveTo(-42, py);
      hctx.lineTo(-18, py);
      hctx.moveTo(18, py);
      hctx.lineTo(42, py);
      hctx.stroke();
    });
    hctx.restore();

    // Flight-Path Vector Circle + Wings
    hctx.beginPath();
    hctx.arc(hCx, hCy, 9, 0, Math.PI * 2);
    hctx.moveTo(hCx - 24, hCy);
    hctx.lineTo(hCx - 9, hCy);
    hctx.moveTo(hCx + 9, hCy);
    hctx.lineTo(hCx + 24, hCy);
    hctx.moveTo(hCx, hCy - 9);
    hctx.lineTo(hCx, hCy - 17);
    hctx.stroke();

    // Left SPD & Right ALT HUD readouts
    hctx.font = 'bold 18px monospace';
    hctx.textAlign = 'left';
    hctx.strokeRect(14, 108, 72, 34);
    hctx.fillText(String(kmh), 22, 131);

    hctx.textAlign = 'right';
    hctx.strokeRect(298, 108, 72, 34);
    hctx.fillText(`${altM}m`, 362, 131);

    hctx.textAlign = 'center';
    hctx.font = 'bold 14px monospace';
    hctx.fillText(`HDG ${String(hdgDeg).padStart(3, '0')}`, hCx, 26);
    if (this.nitroActive) {
      hctx.fillText('AFTERBURNER', hCx, 238);
    }

    av.hudTex.needsUpdate = true;
  }

  update(dt, controls, weather, queryColliders, particles, getSurfaceHeight, onCollision, isOccupied = true, parkedVehicles = []) {
    const p = this.spec.physics;
    const wet = weather ? weather.rainIntensity : 0;

    // SpotLight headlights (auto at night/rain OR manual [L] toggle!)
    const sg = this.mesh.userData.headlightSpotGroup;
    if (sg && sg.userData.spot) {
      const autoOn = weather && (weather.nightFactor > 0.2 || wet > 0.35);
      const wantOn = this.headlightsOverride !== null ? this.headlightsOverride : autoOn;
      const targetIntensity = isOccupied && wantOn ? 28 + (weather ? weather.nightFactor * 48 : 30) : 0;
      sg.userData.spot.intensity = THREE.MathUtils.lerp(sg.userData.spot.intensity, targetIntensity, dt * 5);
    }

    // Hide seated driver when car is unoccupied or inside cockpit view!
    if (this.mesh.userData.driverMesh) {
      this.mesh.userData.driverMesh.visible = isOccupied && !(this.mesh.userData.cockpitGroup && this.mesh.userData.cockpitGroup.visible);
    }

    // Dedicated High-Altitude Helicopter & Airplane Flight Engines!
    if (this.spec.isAirplane || this.mesh.userData.isAirplane) {
      this._updateAirplane(dt, controls, weather, queryColliders, particles, getSurfaceHeight, onCollision, isOccupied);
      return;
    }
    if (this.spec.isAircraft || this.mesh.userData.isHelicopter) {
      this._updateHelicopter(dt, controls, weather, queryColliders, particles, getSurfaceHeight, onCollision, isOccupied);
      return;
    }

    if (!isOccupied) {
      this.velocity.multiplyScalar(Math.max(0, 1 - 3.8 * dt));
      this.speed *= Math.max(0, 1 - 3.8 * dt);
      this.position.addScaledVector(this.velocity, dt);
      this.mesh.position.copy(this.position);
      return;
    }

    const steerTarget = controls.steer;
    const steerSpeed = steerTarget !== 0 ? 7.8 : 11.5;
    this.smoothSteer = THREE.MathUtils.lerp(this.smoothSteer, steerTarget, Math.min(1, dt * steerSpeed));
    this.smoothThrottle = THREE.MathUtils.lerp(this.smoothThrottle, controls.throttle, Math.min(1, dt * 6.5));

    const hasFuel = p.fuelDrain === 0 || this.fuel > 0.2;
    const fuelMult = hasFuel ? 1 : 0;
    const fwd = new THREE.Vector3(Math.sin(this.rotY), 0, Math.cos(this.rotY));
    const right = new THREE.Vector3(Math.cos(this.rotY), 0, -Math.sin(this.rotY));

    const forwardVel = this.velocity.dot(fwd);
    let lateralVel = this.velocity.dot(right);

    // Nitro Turbo Boost [Shift or N]
    this.nitroActive = !!(controls.nitro && controls.throttle > 0 && this.nitro > 2 && hasFuel);
    if (this.nitroActive) {
      this.nitro = Math.max(0, this.nitro - dt * 24);
    } else {
      this.nitro = Math.min(100, this.nitro + dt * 10.5);
    }
    const nitroAccelMult = this.nitroActive ? 1.75 : 1;
    const nitroSpeedMult = this.nitroActive ? 1.38 : 1;

    // Multi-gear torque curve: strong launch + exhilarating mid/high-end pull on Supercars & Bikes!
    const speedNorm = Math.min(1, Math.abs(forwardVel) / Math.max(10, p.maxSpeed));
    const torqueCurve = 1.08 - speedNorm * 0.18;

    let accel = 0;
    let isBraking = false;
    if (this.smoothThrottle > 0.05 && controls.brake === 0) {
      accel = p.accel * torqueCurve * this.smoothThrottle * fuelMult * nitroAccelMult;
    } else if (controls.brake > 0) {
      if (forwardVel > 1.2) {
        accel = -p.brake;
        isBraking = true;
      } else {
        accel = -p.accel * 0.65 * fuelMult;
      }
    }

    let nextFwd = forwardVel + accel * dt;
    const drag = controls.handbrake ? 2.5 : 0.72;
    if (controls.throttle === 0 && controls.brake === 0) {
      nextFwd *= Math.max(0, 1 - drag * dt);
    }

    const maxFwd = p.maxSpeed * nitroSpeedMult * (1 - wet * 0.07);
    nextFwd = THREE.MathUtils.clamp(nextFwd, -p.reverseSpeed, maxFwd);
    if (!hasFuel && Math.abs(nextFwd) > 0.05) {
      nextFwd *= Math.max(0, 1 - 1.6 * dt);
    }

    // High-speed stabilized steering (planted & razor-precise even at 450–585 KM/H!)
    const speedFactor = Math.min(1, Math.abs(nextFwd) / 5.2);
    const highSpeedDamp = 1 - Math.min(0.58, (Math.abs(nextFwd) / (p.maxSpeed * 1.15)) * 0.58);
    const dirSign = nextFwd >= -0.2 ? 1 : -1;
    const turnBoost = controls.handbrake ? 1.42 : 1;
    this.rotY += (this.smoothSteer * p.turnRate * speedFactor * highSpeedDamp * dirSign * turnBoost + this.angularVel) * dt;
    this.angularVel *= Math.max(0, 1 - 6.0 * dt);

    fwd.set(Math.sin(this.rotY), 0, Math.cos(this.rotY));
    right.set(Math.cos(this.rotY), 0, -Math.sin(this.rotY));

    const baseGrip = controls.handbrake ? p.driftGrip : p.grip;
    const effectiveGrip = baseGrip * (1 - wet * 0.32);
    lateralVel *= Math.max(0, 1 - effectiveGrip * dt);

    this.velocity.copy(fwd).multiplyScalar(nextFwd).addScaledVector(right, lateralVel);
    this.speed = nextFwd;
    this.drifting = (controls.handbrake && Math.abs(this.speed) > 9) || Math.abs(lateralVel) > 5.2;

    // Up to 18x anti-tunneling sub-steps at 800+ KM/H so high-speed hypercars NEVER clip through buildings, pillars, or parked cars!
    const steps = Math.min(18, Math.max(1, Math.ceil(Math.abs(this.speed) / 7.0)));
    const stepDt = dt / steps;
    const r = this.getRadius();
    const myExt = getVehicleHalfExtents(this.vehicleId);
    const b = this.city.bounds;

    for (let s = 0; s < steps; s++) {
      this.position.addScaledVector(this.velocity, stepDt);

      if (getSurfaceHeight) {
        const targetY = getSurfaceHeight(this.position.x, this.position.z, this.position.y);
        this.position.y = THREE.MathUtils.lerp(this.position.y, targetY, Math.min(1, stepDt * 20));
      }

      if (this.position.x < b.minX || this.position.x > b.maxX) {
        this.position.x = THREE.MathUtils.clamp(this.position.x, b.minX, b.maxX);
        this.velocity.x *= -0.3;
      }
      if (this.position.z < b.minZ || this.position.z > b.maxZ) {
        this.position.z = THREE.MathUtils.clamp(this.position.z, b.minZ, b.maxZ);
        this.velocity.z *= -0.3;
      }

      const nearby = queryColliders ? queryColliders(this.position.x, this.position.z, r + 2) : [];
      for (let i = 0; i < nearby.length; i++) {
        const c = nearby[i];
        if (this.position.y > (c.height || 10) - 0.5) continue;

        const closestX = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
        const closestZ = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
        const dx = this.position.x - closestX;
        const dz = this.position.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < r * r) {
          let nx = 0;
          let nz = 0;
          let overlap = 0;

          if (distSq < 0.0001) {
            const dl = Math.abs(this.position.x - c.minX);
            const dr = Math.abs(c.maxX - this.position.x);
            const dt2 = Math.abs(this.position.z - c.minZ);
            const db = Math.abs(c.maxZ - this.position.z);
            const m = Math.min(dl, dr, dt2, db);
            if (m === dl) { nx = -1; overlap = dl + r; }
            else if (m === dr) { nx = 1; overlap = dr + r; }
            else if (m === dt2) { nz = -1; overlap = dt2 + r; }
            else { nz = 1; overlap = db + r; }
          } else {
            const dist = Math.sqrt(distSq);
            overlap = r - dist;
            nx = dx / dist;
            nz = dz / dist;
          }

          this.position.x += nx * overlap;
          this.position.z += nz * overlap;

          const vn = this.velocity.x * nx + this.velocity.z * nz;
          const impact = Math.abs(vn);

          if (vn < 0) {
            const restitution = impact > 14 ? 0.36 : 0.18;
            this.velocity.x -= nx * vn * (1 + restitution);
            this.velocity.z -= nz * vn * (1 + restitution);
            const cross = fwd.x * nz - fwd.z * nx;
            this.angularVel += THREE.MathUtils.clamp(cross * impact * 0.14, -2.6, 2.6);
          }

          this.velocity.multiplyScalar(impact > 12 ? 0.65 : 0.84);
          this.speed = this.velocity.dot(fwd);

          if (impact > 4.5 && performance.now() - this.lastHitTime > 200) {
            this.lastHitTime = performance.now();
            this.damage = Math.min(100, this.damage + (impact * 0.3) / p.durability);
            this.shake = Math.min(1.1, impact / 18);
            this.suspVel += Math.min(2.8, impact * 0.08);
            this.pitch += Math.min(0.08, impact * 0.004);
            if (particles) particles.spawnSparks(closestX, this.position.y + 0.85, closestZ, Math.min(12, Math.ceil(impact * 0.45)));
            if (onCollision) onCollision(impact, c.kind);
          }
        }
      }

      // 100% Solid Sub-Stepped OBB Collision against ALL Parked Vehicles (cars, buses, army trucks, choppers, planes)!
      if (parkedVehicles && parkedVehicles.length > 0 && this.position.y < 2.6) {
        for (let pi = 0; pi < parkedVehicles.length; pi++) {
          const pv = parkedVehicles[pi];
          if (!pv || !pv.mesh || !pv.mesh.visible) continue;
          const pvExt = getVehicleHalfExtents(pv.type);
          const hit = resolveOBBvsOBB(
            this.position.x, this.position.z, this.rotY, myExt.hw, myExt.hl,
            pv.mesh.position.x, pv.mesh.position.z, pv.mesh.rotation.y, pvExt.hw, pvExt.hl
          );
          if (hit) {
            this.position.x += hit.nx * hit.overlap;
            this.position.z += hit.nz * hit.overlap;
            const vn = this.velocity.x * hit.nx + this.velocity.z * hit.nz;
            const impact = Math.abs(vn);
            if (vn < 0) {
              this.velocity.x -= hit.nx * vn * 1.25;
              this.velocity.z -= hit.nz * vn * 1.25;
              const cross = fwd.x * hit.nz - fwd.z * hit.nx;
              this.angularVel += THREE.MathUtils.clamp(cross * impact * 0.12, -2.2, 2.2);
            }
            this.velocity.multiplyScalar(0.75);
            this.speed = this.velocity.dot(fwd);
            if (impact > 5 && performance.now() - this.lastHitTime > 220) {
              this.lastHitTime = performance.now();
              this.damage = Math.min(100, this.damage + (impact * 0.25) / p.durability);
              this.shake = Math.min(0.9, impact / 20);
              if (particles && impact > 10) {
                particles.spawnSparks(
                  (this.position.x + pv.mesh.position.x) * 0.5,
                  this.position.y + 0.75,
                  (this.position.z + pv.mesh.position.z) * 0.5,
                  4
                );
              }
              if (onCollision) onCollision(impact, 'vehicle');
            }
          }
        }
      }
    }

    // Speed breaker bounce
    if (this.position.y < 0.8 && this.city.speedBreakers && Math.abs(this.speed) > 4 && performance.now() - this.lastBreakerTime > 650) {
      for (const sb of this.city.speedBreakers) {
        if (Math.hypot(this.position.x - sb.x, this.position.z - sb.z) < sb.width * 0.48) {
          if (Math.abs(this.position.x - sb.x) < 2.4 || Math.abs(this.position.z - sb.z) < 2.4) {
            this.lastBreakerTime = performance.now();
            this.suspVel = Math.min(4.2, Math.abs(this.speed) * 0.12);
            this.pitch -= 0.045;
            break;
          }
        }
      }
    }

    this.suspVel += (-this.suspY * 45 - this.suspVel * 6.5) * dt;
    this.suspY += this.suspVel * dt;

    const targetRoll = -this.smoothSteer * Math.min(1, Math.abs(this.speed) / 24) * 0.075;
    const targetPitch = isBraking || controls.handbrake ? 0.055 : controls.throttle > 0 ? -0.032 : 0;
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, dt * 8);
    this.pitch = THREE.MathUtils.lerp(this.pitch, targetPitch, dt * 7);

    // Standard Long-Lasting Fuel Consumption (~12–16 minutes continuous driving per full tank!)
    if (p.fuelDrain > 0) {
      if (Math.abs(this.speed) > 0.5 && controls.throttle > 0) {
        const nitroBurn = this.nitroActive ? 1.65 : 1.0;
        this.fuel = Math.max(0, this.fuel - dt * p.fuelDrain * 0.085 * nitroBurn * (0.4 + Math.abs(this.speed) / p.maxSpeed));
      } else if (Math.abs(this.speed) > 0.4) {
        this.fuel = Math.max(0, this.fuel - dt * p.fuelDrain * 0.008);
      }
    }

    // Clean attached 3D exhaust Nitro flame cones (ZERO flying particle bubbles!)
    if (this.mesh.userData.nitroFlames) {
      const flicker = 0.85 + Math.random() * 0.35;
      this.mesh.userData.nitroFlames.forEach((fl) => {
        fl.visible = this.nitroActive;
        if (this.nitroActive) fl.scale.set(1, flicker, 1);
      });
    }
    // Subtle soft tire mist ONLY on real high-angle car drifts (never on buses/aircraft, zero soap bubbles!)
    if (this.drifting && this.vehicleId !== 'bus' && Math.abs(this.speed) > 15 && particles && Math.random() < 0.35) {
      particles.spawnSmoke(this.position.x - fwd.x * 1.65, this.position.y + 0.18, this.position.z - fwd.z * 1.65);
    }
    if (this.damage > 82 && particles && Math.random() < 0.22) {
      particles.spawnSmoke(this.position.x + fwd.x * 1.6, this.position.y + 1.0, this.position.z + fwd.z * 1.6);
    }

    if (this.mesh.userData.wheels) {
      this.mesh.userData.wheels.forEach((w) => {
        if (w.userData.spin) w.userData.spin.rotation.x += this.speed * dt * 2.1;
      });
    }
    if (this.mesh.userData.frontWheels) {
      this.mesh.userData.frontWheels.forEach((fw) => {
        fw.rotation.y = this.smoothSteer * 0.48;
      });
    }
    if (this.mesh.userData.steerWheel) {
      this.mesh.userData.steerWheel.rotation.z = this.smoothSteer * 1.9;
    }
    this._updateCarClusterDisplay();

    if (this.mesh.userData.brakeLights) {
      const col = (isBraking || controls.handbrake) ? 0xff2222 : 0x7f1d1d;
      this.mesh.userData.brakeLights.forEach((bl) => bl.material.color.setHex(col));
    }
    this.blinkPhase += dt * 7.5;
    const blinkOn = Math.sin(this.blinkPhase) > 0;
    if (this.mesh.userData.leftIndicators) {
      const c = controls.steer > 0.2 && blinkOn ? 0xfbbf24 : 0x78350f;
      this.mesh.userData.leftIndicators.forEach((el) => el.material.color.setHex(c));
    }
    if (this.mesh.userData.rightIndicators) {
      const c = controls.steer < -0.2 && blinkOn ? 0xfbbf24 : 0x78350f;
      this.mesh.userData.rightIndicators.forEach((el) => el.material.color.setHex(c));
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotY;
    if (this.mesh.userData.bodyTilt) {
      this.mesh.userData.bodyTilt.position.y = Math.max(-0.08, this.suspY);
      this.mesh.userData.bodyTilt.rotation.x = this.pitch;
      this.mesh.userData.bodyTilt.rotation.z = this.roll;
    }

    this.shake = Math.max(0, this.shake - dt * 3.4);
  }

  _updateHelicopter(dt, controls, weather, queryColliders, particles, getSurfaceHeight, onCollision, isOccupied) {
    const p = this.spec.physics;
    const hasFuel = this.fuel > 0.2;
    const baseGround = getSurfaceHeight ? getSurfaceHeight(this.position.x, this.position.z, this.position.y) : 0;

    // Support landing cleanly on ANY Dhaka building rooftop or helipad!
    let landingY = baseGround;
    const nearby = queryColliders ? queryColliders(this.position.x, this.position.z, 4.0) : [];
    for (let i = 0; i < nearby.length; i++) {
      const c = nearby[i];
      if (
        c.kind === 'building' &&
        this.position.x >= c.minX + 0.5 && this.position.x <= c.maxX - 0.5 &&
        this.position.z >= c.minZ + 0.5 && this.position.z <= c.maxZ - 0.5 &&
        this.position.y >= (c.height || 10) - 1.5
      ) {
        landingY = Math.max(landingY, c.height || 0);
      }
    }

    const targetRotor = isOccupied && hasFuel ? (controls.climb || controls.throttle > 0 ? 28 : 19) : 0;
    this.rotorSpeed = THREE.MathUtils.lerp(this.rotorSpeed, targetRotor, Math.min(1, dt * (isOccupied ? 3.2 : 1.4)));
    if (this.mesh.userData.mainRotor) {
      this.mesh.userData.mainRotor.rotation.y += this.rotorSpeed * dt;
    }
    if (this.mesh.userData.tailRotor) {
      this.mesh.userData.tailRotor.rotation.x += this.rotorSpeed * 2.8 * dt;
    }
    if (this.mesh.userData.rotorDisc) {
      this.mesh.userData.rotorDisc.material.opacity = THREE.MathUtils.clamp((this.rotorSpeed - 10) / 15, 0, 0.24);
    }

    if (!isOccupied) {
      this.velocity.multiplyScalar(Math.max(0, 1 - 2.6 * dt));
      this.speed = Math.hypot(this.velocity.x, this.velocity.z);
      if (this.position.y > landingY + 0.05) {
        this.vertVel -= 14 * dt;
        this.position.y = Math.max(landingY, this.position.y + this.vertVel * dt);
      } else {
        this.vertVel = 0;
        this.position.y = landingY;
      }
      this.pitch = THREE.MathUtils.lerp(this.pitch, 0, dt * 5);
      this.roll = THREE.MathUtils.lerp(this.roll, 0, dt * 5);
      this.mesh.position.copy(this.position);
      this.mesh.rotation.y = this.rotY;
      if (this.mesh.userData.bodyTilt) {
        this.mesh.userData.bodyTilt.rotation.x = this.pitch;
        this.mesh.userData.bodyTilt.rotation.z = this.roll;
      }
      return;
    }

    // Silky-Smooth Stabilized Helicopter Flight Controls (hover auto-leveling, speed-coupled banking, gentle rooftop/pad cushion!)
    this.smoothSteer = THREE.MathUtils.lerp(this.smoothSteer, controls.steer, 1 - Math.exp(-5.8 * dt));
    this.smoothThrottle = THREE.MathUtils.lerp(this.smoothThrottle, controls.throttle - controls.brake, 1 - Math.exp(-4.6 * dt));

    this.nitroActive = !!(controls.nitro && (controls.throttle > 0 || controls.climb) && this.nitro > 2 && hasFuel);
    if (this.nitroActive) this.nitro = Math.max(0, this.nitro - dt * 20);
    else this.nitro = Math.min(100, this.nitro + dt * 11);

    // Smooth yaw with gentle speed-adaptive turn feel
    const yawRate = 1.95 + Math.min(0.45, (this.speed / Math.max(10, p.maxSpeed)) * 0.45);
    this.rotY += this.smoothSteer * yawRate * dt;
    const fwd = new THREE.Vector3(Math.sin(this.rotY), 0, Math.cos(this.rotY));

    // Collective Lift up to 1,200m + Auto-Hover Altitude Hold + Soft Ground Touchdown Cushion!
    const distToGround = this.position.y - landingY;
    let targetVy = 0;
    if (!hasFuel) {
      targetVy = -8.5;
    } else if (controls.climb) {
      targetVy = this.nitroActive ? 68 : 48;
    } else if (controls.descend) {
      targetVy = distToGround < 6 ? -Math.max(4.5, distToGround * 3.2) : -34;
    } else if (controls.throttle > 0 && distToGround < 118) {
      targetVy = distToGround < 25 ? 24 : 30;
    }
    this.vertVel = THREE.MathUtils.lerp(this.vertVel, targetVy, 1 - Math.exp(-5.2 * dt));
    this.position.y = THREE.MathUtils.clamp(this.position.y + this.vertVel * dt, landingY, 1200);
    if (this.position.y <= landingY + 0.02 && this.vertVel < 0) this.vertVel = 0;

    const airborne = this.position.y > landingY + 0.6;
    const maxAirSpeed = p.maxSpeed * (this.nitroActive ? 1.4 : 1.0);
    const targetFwd = airborne && hasFuel ? this.smoothThrottle * maxAirSpeed : 0;
    const horizAlpha = 1 - Math.exp(-3.4 * dt);
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, fwd.x * targetFwd, horizAlpha);
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, fwd.z * targetFwd, horizAlpha);

    this.position.x = THREE.MathUtils.clamp(this.position.x + this.velocity.x * dt, this.city.bounds.minX, this.city.bounds.maxX);
    this.position.z = THREE.MathUtils.clamp(this.position.z + this.velocity.z * dt, this.city.bounds.minZ, this.city.bounds.maxZ);

    const r = 2.6;
    for (let i = 0; i < nearby.length; i++) {
      const c = nearby[i];
      if (this.position.y >= (c.height || 10) - 0.6) continue;
      const cx = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
      const dx = this.position.x - cx;
      const dz = this.position.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < r * r) {
        const d = Math.sqrt(dSq) || 0.01;
        this.position.x += (dx / d) * (r - d);
        this.position.z += (dz / d) * (r - d);
        this.velocity.multiplyScalar(0.5);
        if (performance.now() - this.lastHitTime > 350) {
          this.lastHitTime = performance.now();
          this.damage = Math.min(100, this.damage + 4);
          this.shake = 0.45;
          if (particles) particles.spawnSparks(cx, this.position.y + 1.5, cz, 8);
          if (onCollision) onCollision(12, c.kind);
        }
      }
    }

    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (airborne && hasFuel) {
      const burn = this.nitroActive ? 1.45 : 1.0;
      this.fuel = Math.max(0, this.fuel - dt * p.fuelDrain * 0.045 * burn);
    }

    const targetPitch = airborne ? this.smoothThrottle * 0.22 - this.vertVel * 0.003 : 0;
    const targetRoll = airborne ? -this.smoothSteer * 0.38 : 0;
    this.pitch = THREE.MathUtils.lerp(this.pitch, targetPitch, Math.min(1, dt * 5.4));
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, Math.min(1, dt * 5.4));

    if (this.mesh.userData.steerWheel) {
      this.mesh.userData.steerWheel.rotation.z = this.smoothSteer * 0.72;
      this.mesh.userData.steerWheel.rotation.x = -0.12 + this.pitch * 0.65;
      if (this.mesh.userData.avionics) {
        this.mesh.userData.steerWheel.position.z = this.mesh.userData.avionics.baseYokeZ - this.pitch * 0.08;
      }
    }
    if (this.mesh.userData.throttleGroup) {
      this.mesh.userData.throttleGroup.rotation.x = THREE.MathUtils.lerp(
        this.mesh.userData.throttleGroup.rotation.x,
        (Math.max(0, this.smoothThrottle) * 0.55) + (this.nitroActive ? 0.2 : 0),
        dt * 8
      );
    }
    this._updateAviationDisplays(Math.max(0, this.smoothThrottle), !airborne);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotY;
    if (this.mesh.userData.bodyTilt) {
      this.mesh.userData.bodyTilt.position.y = airborne ? Math.sin(performance.now() * 0.004) * 0.06 : 0;
      this.mesh.userData.bodyTilt.rotation.x = this.pitch;
      this.mesh.userData.bodyTilt.rotation.z = this.roll;
    }
    this.shake = Math.max(0, this.shake - dt * 3.4);
  }

  _updateAirplane(dt, controls, weather, queryColliders, particles, getSurfaceHeight, onCollision, isOccupied) {
    const p = this.spec.physics;
    const hasFuel = this.fuel > 0.2;
    const groundY = getSurfaceHeight ? getSurfaceHeight(this.position.x, this.position.z, this.position.y) : 0;

    if (!isOccupied) {
      this.velocity.multiplyScalar(Math.max(0, 1 - 2.2 * dt));
      this.speed = Math.hypot(this.velocity.x, this.velocity.z);
      if (this.position.y > groundY + 0.05) {
        this.vertVel -= 15 * dt;
        this.position.y = Math.max(groundY, this.position.y + this.vertVel * dt);
      } else {
        this.vertVel = 0;
        this.position.y = groundY;
      }
      if (this.mesh.userData.landingGear) this.mesh.userData.landingGear.visible = this.position.y < groundY + 8;
      this.mesh.position.copy(this.position);
      this.mesh.rotation.y = this.rotY;
      return;
    }

    this.smoothSteer = THREE.MathUtils.lerp(this.smoothSteer, controls.steer, Math.min(1, dt * 5.6));
    this.smoothThrottle = THREE.MathUtils.lerp(this.smoothThrottle, controls.throttle, Math.min(1, dt * 4.5));

    // Shift or N triggers Jet Afterburner (up to 720 KM/H & rapid climb to 950m!)
    this.nitroActive = !!(controls.nitro && controls.throttle > 0 && this.nitro > 2 && hasFuel);
    if (this.nitroActive) this.nitro = Math.max(0, this.nitro - dt * 20);
    else this.nitro = Math.min(100, this.nitro + dt * 10);

    const airborne = this.position.y > groundY + 1.2;
    const maxSpd = p.maxSpeed * (this.nitroActive ? 1.35 : 1.0);
    const minCruise = airborne ? 44 : 0;

    let fwdSpeed = this.speed;
    if (controls.throttle > 0 && hasFuel) {
      fwdSpeed += p.accel * (this.nitroActive ? 1.65 : 1.0) * dt;
    } else if (controls.brake > 0) {
      fwdSpeed -= p.brake * (airborne ? 0.65 : 1.3) * dt;
    } else if (!airborne) {
      fwdSpeed *= Math.max(0, 1 - 1.2 * dt);
    } else {
      fwdSpeed = THREE.MathUtils.lerp(fwdSpeed, Math.max(minCruise, fwdSpeed * 0.994), dt * 1.4);
    }
    fwdSpeed = THREE.MathUtils.clamp(fwdSpeed, airborne ? minCruise : -10, maxSpd);
    this.speed = fwdSpeed;

    // Responsive ground nose-wheel steering + sweeping high-altitude jet banking turns!
    const turnScale = airborne ? 1.42 : Math.min(1, Math.abs(fwdSpeed) / 10) * 1.65;
    this.rotY += this.smoothSteer * turnScale * dt;

    // High-Altitude Sky Ceiling up to 1,600 METERS (soar smoothly way above the entire Greater Dhaka skyline & clouds!):
    // - Space / CLIMB climbs rapidly at 68–92 m/s all the way to 1,600m!
    // - Q / Ctrl / X / LAND descends smoothly at 44 m/s for low flybys or runway touchdown!
    // - Holding W past takeoff speed (28 m/s) automatically climbs clear of ALL Dhaka skyscrapers up to 168m sky cruise!
    let targetVy = 0;
    const canLift = fwdSpeed > 22 && hasFuel;
    if (!hasFuel && airborne) {
      targetVy = -12;
    } else if (controls.climb && canLift) {
      targetVy = this.nitroActive ? 92 : 68;
    } else if (controls.descend) {
      targetVy = -44;
    } else if (controls.throttle > 0 && fwdSpeed > 28 && this.position.y < groundY + 168) {
      targetVy = 38; // Swiftly clears every building rooftop in Dhaka right after takeoff!
    }
    this.vertVel = THREE.MathUtils.lerp(this.vertVel, targetVy, Math.min(1, dt * 4.4));
    this.position.y = THREE.MathUtils.clamp(this.position.y + this.vertVel * dt, groundY, 1600);
    if (this.position.y <= groundY + 0.02 && this.vertVel < 0) this.vertVel = 0;

    // Auto-retract landing gear cleanly above 7m!
    const gearDown = this.position.y < groundY + 7.0;
    if (this.mesh.userData.landingGear) {
      this.mesh.userData.landingGear.visible = gearDown;
    }

    const fwd = new THREE.Vector3(Math.sin(this.rotY), 0, Math.cos(this.rotY));
    const right = new THREE.Vector3(Math.cos(this.rotY), 0, -Math.sin(this.rotY));
    this.velocity.copy(fwd).multiplyScalar(fwdSpeed);
    this.position.x = THREE.MathUtils.clamp(this.position.x + this.velocity.x * dt, this.city.bounds.minX, this.city.bounds.maxX);
    this.position.z = THREE.MathUtils.clamp(this.position.z + this.velocity.z * dt, this.city.bounds.minZ, this.city.bounds.maxZ);

    // Building collision only when flying low below a building's rooftop height
    const nearby = queryColliders ? queryColliders(this.position.x, this.position.z, 5.5) : [];
    const r = 3.2;
    for (let i = 0; i < nearby.length; i++) {
      const c = nearby[i];
      if (this.position.y >= (c.height || 10) - 0.5) continue;
      const cx = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
      const dx = this.position.x - cx;
      const dz = this.position.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < r * r) {
        const d = Math.sqrt(dSq) || 0.01;
        this.position.x += (dx / d) * (r - d);
        this.position.z += (dz / d) * (r - d);
        this.speed *= 0.55;
        if (performance.now() - this.lastHitTime > 350) {
          this.lastHitTime = performance.now();
          this.damage = Math.min(100, this.damage + 6);
          this.shake = 0.6;
          if (particles) particles.spawnSparks(cx, this.position.y + 1.4, cz, 10);
          if (onCollision) onCollision(15, c.kind);
        }
      }
    }

    if (fwdSpeed > 2 && hasFuel) {
      const burn = this.nitroActive ? 1.45 : 1.0;
      this.fuel = Math.max(0, this.fuel - dt * p.fuelDrain * 0.042 * burn);
    }

    // Clean attached turbofan afterburner glow cones ONLY (ZERO wingtip smoke bubbles or flying particle balls!)
    if (this.mesh.userData.nitroFlames) {
      const abScale = 0.9 + Math.random() * 0.3;
      this.mesh.userData.nitroFlames.forEach((fl) => {
        fl.visible = this.nitroActive;
        if (this.nitroActive) fl.scale.set(1, abScale, 1);
      });
    }

    // Dramatic realistic jet nose pitch & sweeping wing bank!
    const targetPitch = airborne ? THREE.MathUtils.clamp(-this.vertVel * 0.0065, -0.38, 0.34) : 0;
    const targetRoll = airborne ? -this.smoothSteer * 0.62 : -this.smoothSteer * 0.04;
    this.pitch = THREE.MathUtils.lerp(this.pitch, targetPitch, Math.min(1, dt * 5.0));
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, Math.min(1, dt * 5.0));

    // Animate 3D Flight Yoke (roll + push/pull pitch) & Twin Throttle Levers + Live Glass Avionics!
    if (this.mesh.userData.steerWheel) {
      this.mesh.userData.steerWheel.rotation.z = this.smoothSteer * 0.88;
      this.mesh.userData.steerWheel.rotation.x = -0.12 + this.pitch * 0.55;
      if (this.mesh.userData.avionics) {
        this.mesh.userData.steerWheel.position.z = this.mesh.userData.avionics.baseYokeZ - this.pitch * 0.09;
      }
    }
    if (this.mesh.userData.throttleGroup) {
      this.mesh.userData.throttleGroup.rotation.x = THREE.MathUtils.lerp(
        this.mesh.userData.throttleGroup.rotation.x,
        (this.smoothThrottle * 0.58) + (this.nitroActive ? 0.22 : 0),
        dt * 8
      );
    }
    this._updateAviationDisplays(this.smoothThrottle, gearDown);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotY;
    if (this.mesh.userData.bodyTilt) {
      this.mesh.userData.bodyTilt.position.y = 0;
      this.mesh.userData.bodyTilt.rotation.x = this.pitch;
      this.mesh.userData.bodyTilt.rotation.z = this.roll;
    }
    this.shake = Math.max(0, this.shake - dt * 3.4);
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }
}
