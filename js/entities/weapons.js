// V13 On-foot weapon system: Padma Pistol (semi-auto) and Meghna Assault Rifle (full-auto).
// Hitscan with soft auto-aim, wall-stopping bullets, tracers, muzzle flash, recoil and auto-reload.
import * as THREE from 'three';

export const WEAPONS = {
  pistol: { id: 'pistol', name: 'Padma Pistol', nameBn: 'পদ্মা পিস্তল', mag: 12, reserve: 96, rate: 0.24, range: 95, spread: 0.011, auto: false, reload: 1.05, pellets: 1 },
  rifle: { id: 'rifle', name: 'Meghna Rifle', nameBn: 'মেঘনা রাইফেল', mag: 30, reserve: 180, rate: 0.092, range: 175, spread: 0.02, auto: true, reload: 1.65, pellets: 1 },
  smg: { id: 'smg', name: 'Sundarban SMG', nameBn: 'সুন্দরবন এসএমজি', mag: 36, reserve: 216, rate: 0.068, range: 125, spread: 0.026, auto: true, reload: 1.35, pellets: 1 },
  shotgun: { id: 'shotgun', name: 'Shapla Shotgun', nameBn: 'শাপলা শটগান', mag: 8, reserve: 48, rate: 0.68, range: 52, spread: 0.075, auto: false, reload: 1.85, pellets: 5 },
  sniper: { id: 'sniper', name: 'Padma Sniper', nameBn: 'পদ্মা স্নাইপার', mag: 5, reserve: 35, rate: 0.92, range: 320, spread: 0.002, auto: false, reload: 2.0, pellets: 1 },
};

function flashTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,250,220,1)');
  g.addColorStop(0.4, 'rgba(255,190,70,0.8)');
  g.addColorStop(1, 'rgba(255,120,20,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Guns are built in the right-wrist space: barrel along local -Y, gun "up" is local +Z.
function buildPistol() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35, metalness: 0.7 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.7 });
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.05), steel);
  slide.position.set(0, -0.12, 0.03);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 8), steel);
  barrel.position.set(0, -0.245, 0.03);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.05, 0.11), grip);
  handle.position.set(0, -0.03, -0.03);
  handle.rotation.x = -0.18;
  g.add(slide, barrel, handle);
  g.userData.muzzle = new THREE.Vector3(0, -0.28, 0.03);
  return g;
}

function buildRifle() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.4, metalness: 0.65 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.65 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.5, 0.062), steel);
  body.position.set(0, -0.28, 0.03);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.22, 0.05), wood);
  guard.position.set(0, -0.5, 0.012);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), steel);
  barrel.position.set(0, -0.78, 0.03);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.09, 0.14), steel);
  mag.position.set(0, -0.3, -0.07);
  mag.rotation.x = 0.22;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.08), wood);
  stock.position.set(0, 0.17, 0.0);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.03), steel);
  sight.position.set(0, -0.62, 0.075);
  g.add(body, guard, barrel, mag, stock, sight);
  g.userData.muzzle = new THREE.Vector3(0, -0.94, 0.03);
  return g;
}

function buildSMG() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.36, metalness: 0.72 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.34, 0.072), steel);
  body.position.set(0, -0.2, 0.03);
  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 10), accent);
  suppressor.position.set(0, -0.49, 0.03);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.19), steel);
  mag.position.set(0, -0.22, -0.09);
  mag.rotation.x = 0.12;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.22, 0.02), accent);
  rail.position.set(0, -0.22, 0.072);
  g.add(body, suppressor, mag, rail);
  g.userData.muzzle = new THREE.Vector3(0, -0.63, 0.03);
  return g;
}

function buildShotgun() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.38, metalness: 0.72 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.62 });
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.34, 0.07), steel);
  receiver.position.set(0, -0.22, 0.03);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 10), steel);
  barrel.position.set(0, -0.64, 0.042);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 8), steel);
  tube.position.set(0, -0.58, 0.012);
  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.19, 0.048), wood);
  pump.position.set(0, -0.52, 0.01);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.085), wood);
  stock.position.set(0, 0.08, -0.01);
  g.add(receiver, barrel, tube, pump, stock);
  g.userData.muzzle = new THREE.Vector3(0, -0.92, 0.04);
  return g;
}

function buildSniper() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.35, metalness: 0.75 });
  const olive = new THREE.MeshStandardMaterial({ color: 0x36462b, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.56, 0.068), olive);
  body.position.set(0, -0.28, 0.025);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.58, 10), steel);
  barrel.position.set(0, -0.82, 0.032);
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.28, 10), steel);
  scope.position.set(0, -0.32, 0.092);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.28, 0.085), olive);
  stock.position.set(0, 0.14, 0.0);
  g.add(body, barrel, scope, stock);
  g.userData.muzzle = new THREE.Vector3(0, -1.12, 0.032);
  return g;
}

export class WeaponSystem {
  constructor(scene, character) {
    this.scene = scene;
    this.character = character;
    this.equipped = null;
    this.ammo = {
      pistol: { mag: WEAPONS.pistol.mag, reserve: WEAPONS.pistol.reserve },
      rifle: { mag: WEAPONS.rifle.mag, reserve: WEAPONS.rifle.reserve },
      smg: { mag: WEAPONS.smg.mag, reserve: WEAPONS.smg.reserve },
      shotgun: { mag: WEAPONS.shotgun.mag, reserve: WEAPONS.shotgun.reserve },
      sniper: { mag: WEAPONS.sniper.mag, reserve: WEAPONS.sniper.reserve },
    };
    this.cool = 0;
    this.vehCool = 0;
    this.reloadT = 0;
    this.prevFire = false;
    this.meshes = {
      pistol: buildPistol(),
      rifle: buildRifle(),
      smg: buildSMG(),
      shotgun: buildShotgun(),
      sniper: buildSniper(),
    };
    Object.values(this.meshes).forEach((m) => {
      m.visible = false;
      m.position.set(0, -0.03, 0);
      character.rightWrist.add(m);
    });

    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flashTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.flash.scale.set(0.5, 0.5, 1);
    this.flash.visible = false;
    this.flashT = 0;
    scene.add(this.flash);

    this.tracers = [];
    for (let i = 0; i < 6; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0 }));
      line.frustumCulled = false;
      line.visible = false;
      scene.add(line);
      this.tracers.push({ line, life: 0 });
    }

    // 8 Glowing Rotating Tactical Weapon & Ammo Pickup Crates across Greater Dhaka!
    this.pickups = [];
    const crateGeo = new THREE.BoxGeometry(0.92, 0.54, 0.62);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6, emissive: 0x0f766e, emissiveIntensity: 0.45 });
    const ringGeo = new THREE.RingGeometry(0.75, 0.95, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x19d48b, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    [
      [-208, -250], [260, -250], [520, 260], [-520, 260],
      [0, 520], [1040, -1040], [-1040, -1040], [160, -2060],
    ].forEach(([px, pz]) => {
      const g = new THREE.Group();
      const box = new THREE.Mesh(crateGeo, crateMat);
      box.position.y = 0.85;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(box, ring);
      g.position.set(px, 0, pz);
      scene.add(g);
      this.pickups.push({ group: g, box, x: px, z: pz, cool: 0 });
    });
    this.meleeCool = 0;
  }

  refillAllAmmo() {
    Object.keys(WEAPONS).forEach((id) => {
      this.ammo[id].mag = WEAPONS[id].mag;
      this.ammo[id].reserve = WEAPONS[id].reserve;
    });
  }

  equip(id) {
    this.equipped = id && WEAPONS[id] ? id : null;
    this.reloadT = 0;
    this.character.aimWeapon = this.equipped;
    Object.entries(this.meshes).forEach(([k, m]) => { m.visible = k === this.equipped; });
  }

  holster() {
    if (this.equipped) this.equip(null);
  }

  cycle() {
    const order = [null, 'pistol', 'rifle', 'smg', 'shotgun', 'sniper'];
    const i = order.indexOf(this.equipped);
    this.equip(order[(i + 1) % order.length]);
    return this.equipped;
  }

  // Drive-By Shooting (cars/bikes) & Twin Nose-Cannon Fire (Fighter Jet / BD Army Chopper)!
  fireFromVehicle(origin, aimYaw, isCombatAir, ctx) {
    if (this.vehCool > 0) return;
    this.vehCool = isCombatAir ? 0.11 : 0.19;
    const range = isCombatAir ? 260 : 95;
    const dy = isCombatAir ? -0.18 : 0;
    const len = Math.hypot(1, dy);
    const dxn = Math.sin(aimYaw) / len;
    const dzn = Math.cos(aimYaw) / len;
    const dyn = dy / len;
    const ox = origin.x + dxn * (isCombatAir ? 4.5 : 1.6);
    const oy = origin.y + (isCombatAir ? 1.1 : 1.18);
    const oz = origin.z + dzn * (isCombatAir ? 4.5 : 1.6);

    const wall = this._marchWall(ox, oy, oz, dxn, dyn, dzn, range, ctx.queryColliders);
    const hit = ctx.peds ? ctx.peds.raycast(ox, oy, oz, dxn, dyn, dzn, Math.min(range, wall.t)) : null;
    let end = wall;
    if (hit) {
      end = hit.point;
      if (ctx.onPedHit) ctx.onPedHit(hit.ped, dxn, dzn);
    } else if (wall.t < range && ctx.particles) {
      ctx.particles.spawnSparks(wall.x, wall.y, wall.z, isCombatAir ? 10 : 4);
    }

    this.flash.position.set(ox, oy, oz);
    this.flash.visible = true;
    this.flashT = 0.05;
    const tr = this.tracers.find((t) => t.life <= 0) || this.tracers[0];
    const pos = tr.line.geometry.attributes.position;
    pos.setXYZ(0, ox, oy, oz);
    pos.setXYZ(1, end.x, end.y, end.z);
    pos.needsUpdate = true;
    tr.life = 0.09;
    tr.line.visible = true;
    if (ctx.audio) ctx.audio.playGunshot(isCombatAir ? 'rifle' : 'pistol');
    if (ctx.peds) ctx.peds.alertNear(ox, oz, 55);
  }

  startReload() {
    if (!this.equipped || this.reloadT > 0) return;
    const w = WEAPONS[this.equipped];
    const a = this.ammo[this.equipped];
    if (a.mag >= w.mag || a.reserve <= 0) return;
    this.reloadT = w.reload;
  }

  getHudInfo() {
    if (!this.equipped) return null;
    const w = WEAPONS[this.equipped];
    const a = this.ammo[this.equipped];
    return { id: w.id, name: w.name, nameBn: w.nameBn, mag: a.mag, reserve: a.reserve, reloading: this.reloadT > 0 };
  }

  _marchWall(ox, oy, oz, dx, dy, dz, range, query) {
    for (let t = 1; t < range; t += 1.5) {
      const x = ox + dx * t;
      const y = oy + dy * t;
      const z = oz + dz * t;
      if (y < 0.02) return { t, x, y: 0.02, z };
      const near = query(x, z, 1);
      for (let i = 0; i < near.length; i++) {
        const c = near[i];
        if (c.kind === 'water') continue;
        if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y < (c.height || 8)) {
          return { t, x, y, z };
        }
      }
    }
    return { t: range, x: ox + dx * range, y: oy + dy * range, z: oz + dz * range };
  }

  _shoot(aimYaw, ctx) {
    const w = WEAPONS[this.equipped];
    const a = this.ammo[this.equipped];
    const ch = this.character;
    a.mag--;
    this.cool = w.rate;

    const ox = ch.position.x + Math.sin(aimYaw) * 0.4;
    const oz = ch.position.z + Math.cos(aimYaw) * 0.4;
    const oy = ch.position.y + 1.42;

    // soft auto-aim toward the pedestrian nearest the crosshair
    let yaw = aimYaw;
    let dy = 0;
    let bestDiff = 0.2;
    for (const p of ctx.peds.peds) {
      if (p.state === 'dead' || p.state === 'down') continue;
      const dx = p.x - ch.position.x;
      const dz = p.z - ch.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.5 || dist > w.range) continue;
      let diff = Math.atan2(dx, dz) - aimYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < bestDiff) {
        bestDiff = Math.abs(diff);
        yaw = aimYaw + diff * 0.85;
        dy = (p.y + 1.2 - oy) / dist;
      }
    }
    const spreadMult = ctx.aiming ? 0.45 : 1.0;
    yaw += (Math.random() - 0.5) * w.spread * 2 * spreadMult;
    dy += (Math.random() - 0.5) * w.spread * 2 * spreadMult;
    const len = Math.hypot(1, dy);
    const dxn = (Math.sin(yaw)) / len;
    const dzn = (Math.cos(yaw)) / len;
    const dyn = dy / len;

    const wall = this._marchWall(ox, oy, oz, dxn, dyn, dzn, w.range, ctx.queryColliders);
    const hit = ctx.peds.raycast(ox, oy, oz, dxn, dyn, dzn, Math.min(w.range, wall.t));
    let end = wall;
    if (hit) {
      end = hit.point;
      ctx.onPedHit(hit.ped, dxn, dzn);
    } else if (ctx.traffic && ctx.traffic.vehicles) {
      let carHit = null;
      let bestT = Math.min(w.range, wall.t);
      for (const v of ctx.traffic.vehicles) {
        if (!v.mesh || !v.mesh.visible) continue;
        const vx = v.x - ox;
        const vz = v.z - oz;
        const proj = vx * dxn + vz * dzn;
        if (proj < 1.2 || proj > bestT) continue;
        const perpSq = (vx - dxn * proj) ** 2 + (vz - dzn * proj) ** 2;
        if (perpSq < 2.25) {
          bestT = proj;
          carHit = { v, x: ox + dxn * proj, y: Math.max(0.6, oy + dyn * proj), z: oz + dzn * proj };
        }
      }
      if (carHit) {
        end = carHit;
        if (ctx.particles) ctx.particles.spawnSparks(carHit.x, carHit.y, carHit.z, 5);
        if (ctx.onVehicleHit) ctx.onVehicleHit(carHit.v);
      } else if (wall.t < w.range && ctx.particles) {
        ctx.particles.spawnSparks(wall.x, wall.y, wall.z, 3);
      }
    } else if (wall.t < w.range && ctx.particles) {
      ctx.particles.spawnSparks(wall.x, wall.y, wall.z, 3);
    }

    // muzzle point from the real gun mesh
    const gun = this.meshes[this.equipped];
    ch.mesh.updateMatrixWorld(true);
    const mp = gun.localToWorld(gun.userData.muzzle.clone());
    this.flash.position.copy(mp);
    this.flash.visible = true;
    this.flashT = 0.05;

    const tr = this.tracers.find((t) => t.life <= 0) || this.tracers[0];
    const pos = tr.line.geometry.attributes.position;
    pos.setXYZ(0, mp.x, mp.y, mp.z);
    pos.setXYZ(1, end.x, end.y, end.z);
    pos.needsUpdate = true;
    tr.life = 0.07;
    tr.line.visible = true;

    ch.recoil = 1;
    if (ctx.audio) ctx.audio.playGunshot(this.equipped);
    ctx.peds.alertNear(ch.position.x, ch.position.z, 45);
  }

  update(dt, controls, aimYaw, ctx) {
    // tracer + flash fade
    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt;
        t.line.material.opacity = Math.max(0, t.life / 0.07);
        if (t.life <= 0) t.line.visible = false;
      }
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.flashT <= 0) this.flash.visible = false;
    }

    // Animate & check Tactical Weapon/Ammo Pickup Crates across Dhaka
    const chPos = this.character.position;
    for (const pk of this.pickups) {
      pk.box.rotation.y += dt * 1.8;
      pk.box.position.y = 0.85 + Math.sin(performance.now() * 0.004 + pk.x) * 0.14;
      if (pk.cool > 0) {
        pk.cool -= dt;
        pk.group.visible = pk.cool <= 0;
      } else if (ctx && this.character.active && Math.hypot(chPos.x - pk.x, chPos.z - pk.z) < 2.4) {
        this.refillAllAmmo();
        pk.cool = 30;
        pk.group.visible = false;
        if (ctx.onAmmoPickup) ctx.onAmmoPickup();
      }
    }

    // Unarmed Melee Punch, Heavy Kick & Martial Arts Guard when on foot with no gun equipped!
    if (this.meleeCool > 0) this.meleeCool -= dt;
    if (this.vehCool > 0) this.vehCool -= dt;
    if (!this.equipped) {
      const wantPunch = !!(controls && controls.fire);
      const wantKick = !!(controls && controls.kick);
      this.character.guarding = !!(controls && controls.guard && !wantPunch && !wantKick);
      if (ctx && (wantPunch || wantKick) && !this.prevFire && this.meleeCool <= 0) {
        this.meleeCool = wantKick ? 0.44 : 0.32;
        if (wantKick) this.character.triggerKick();
        else this.character.triggerMelee();
        const fx = Math.sin(aimYaw);
        const fz = Math.cos(aimYaw);
        if (ctx.peds) {
          let target = null;
          let bestD = wantKick ? 3.1 : 2.6;
          for (const p of ctx.peds.peds) {
            if (p.state === 'dead' || p.state === 'down') continue;
            const dx = p.x - chPos.x;
            const dz = p.z - chPos.z;
            const d = Math.hypot(dx, dz);
            if (d < bestD && (dx * fx + dz * fz) / (d || 1) > 0.1) {
              bestD = d;
              target = p;
            }
          }
          if (target && ctx.onMeleeHit) ctx.onMeleeHit(target, fx, fz, wantKick);
        }
      }
      this.prevFire = wantPunch || wantKick;
      return;
    }
    this.character.guarding = false;

    const w = WEAPONS[this.equipped];
    const a = this.ammo[this.equipped];
    if (this.cool > 0) this.cool -= dt;

    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        const need = w.mag - a.mag;
        const take = Math.min(need, a.reserve);
        a.mag += take;
        a.reserve -= take;
      }
    }

    const want = !!controls.fire;
    if (want && this.cool <= 0 && this.reloadT <= 0 && (w.auto || !this.prevFire)) {
      if (a.mag > 0) this._shoot(aimYaw, ctx);
      else this.startReload();
    }
    this.prevFire = want;
    if (a.mag <= 0 && this.reloadT <= 0 && a.reserve > 0) this.startReload();
  }
}
