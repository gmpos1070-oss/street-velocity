// V13 Dhaka Street Life — pedestrians who walk the footpaths, flee gunfire, get knocked down by speeding cars,
// are pulled out of hijacked vehicles, and step out of stopped buses / CNGs / cars as passengers.
// Stylized and non-graphic: shot or hit pedestrians simply fall down; nothing gory.
import * as THREE from 'three';
import { getVehicleHalfExtents, resolveCircleVsOBB } from '../core/obbCollision.js';

const SKIN = [0xb87e58, 0x9a6a48, 0xc79068, 0x86563a, 0xd09a72];
const HAIR = [0x111318, 0x1b1410, 0x2a1d14, 0x0d0d10];
const SHIRTS = [0x1e3a5f, 0x2f5a4a, 0x7c3f2c, 0x475569, 0x1e293b, 0xdfd8cc, 0x3b4d63, 0x6b5344, 0x264653, 0x5c4033];
const PANTS = [0x1e293b, 0x334155, 0x3f3a30, 0x111827, 0x44403c];
const MODEST_DRESS = [0x1f5c4e, 0x7c3448, 0x2c4a6e, 0x6d3b5c, 0x8c4a32, 0x365b4c, 0x4a3d6b];
const DUPATTA = [0xe8dfd1, 0xd4a373, 0xa8c5b5, 0xd8b4b8, 0xcbd5e1, 0xe2c799];

const matCache = new Map();
function mat(color) {
  let m = matCache.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02 });
    matCache.set(color, m);
  }
  return m;
}

const faceMatCache = new Map();
function getPedFaceMat(skinHex, female) {
  const key = `${skinHex}_${female ? 'f' : 'm'}`;
  if (faceMatCache.has(key)) return faceMatCache.get(key);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const col = `#${skinHex.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, 128, 128);
  // Subtle facial contour shading
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 0, 26, 128);
  ctx.fillRect(102, 0, 26, 128);
  // Hairline / scalp top
  ctx.fillStyle = '#141418';
  ctx.fillRect(0, 0, 128, 30);
  // Front face centered around u = 0.75 (x ~ 96) or u = 0.25 depending on Sphere UV — draw cleanly on +Z front (x=32 in Three.js SphereGeometry!)
  const fx = 32;
  // Eyebrows
  ctx.fillStyle = '#181412';
  ctx.fillRect(fx - 13, 50, 9, 2.5);
  ctx.fillRect(fx + 4, 50, 9, 2.5);
  // Eyes (sclera + dark iris)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(fx - 12, 56, 7, 4);
  ctx.fillRect(fx + 5, 56, 7, 4);
  ctx.fillStyle = '#141210';
  ctx.fillRect(fx - 10, 56.5, 3.5, 3.5);
  ctx.fillRect(fx + 6.5, 56.5, 3.5, 3.5);
  // Subtle nose bridge shadow
  ctx.fillStyle = 'rgba(60, 32, 18, 0.24)';
  ctx.fillRect(fx - 1.5, 60, 3, 12);
  // Lips
  ctx.fillStyle = female ? '#8f4742' : '#7a453b';
  ctx.fillRect(fx - 6, 77, 12, 3.5);
  // Optional light beard/mustache for some men
  if (!female && (skinHex % 2 === 0)) {
    ctx.fillStyle = 'rgba(20, 18, 16, 0.55)';
    ctx.fillRect(fx - 7, 73, 14, 2.5);
    ctx.fillRect(fx - 8, 82, 16, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.02 });
  faceMatCache.set(key, m);
  return m;
}

let G = null;
function geos() {
  if (G) return G;
  G = {
    torso: new THREE.CapsuleGeometry(0.165, 0.34, 6, 12),
    neck: new THREE.CylinderGeometry(0.052, 0.06, 0.1, 10),
    head: new THREE.SphereGeometry(0.114, 16, 14),
    hair: new THREE.SphereGeometry(0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hijab: new THREE.SphereGeometry(0.128, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.78),
    leg: new THREE.CapsuleGeometry(0.068, 0.58, 5, 10),
    arm: new THREE.CapsuleGeometry(0.046, 0.4, 5, 10),
    hand: new THREE.SphereGeometry(0.042, 8, 6),
    shoe: new THREE.BoxGeometry(0.095, 0.065, 0.2),
    kameez: new THREE.CylinderGeometry(0.165, 0.255, 0.68, 14),
    panjabi: new THREE.CylinderGeometry(0.175, 0.21, 0.54, 12),
    dupatta: new THREE.TorusGeometry(0.185, 0.042, 6, 16),
  };
  return G;
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function buildPedMesh() {
  const g = geos();
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);

  const female = Math.random() < 0.4;
  const wearsHijab = female && Math.random() < 0.62;
  const wearsPanjabi = !female && Math.random() < 0.35;
  const skinHex = pick(SKIN);
  const skin = mat(skinHex);
  const shirtCol = female ? pick(MODEST_DRESS) : pick(SHIRTS);
  const bottomCol = female ? pick([shirtCol, 0xe8dfd1, 0x1e293b]) : pick(PANTS);
  const scarfCol = pick(DUPATTA);

  const torso = new THREE.Mesh(g.torso, mat(shirtCol));
  torso.scale.set(1.04, 1, 0.66);
  torso.position.y = 1.15;
  inner.add(torso);

  const neck = new THREE.Mesh(g.neck, skin);
  neck.position.y = 1.49;
  inner.add(neck);

  // Sculpted anatomical oval human head with realistic face texture facing +Z
  const head = new THREE.Mesh(g.head, getPedFaceMat(skinHex, female));
  head.scale.set(0.92, 1.12, 0.98);
  head.position.y = 1.63;
  head.rotation.y = Math.PI; // align painted face (+Z front)
  inner.add(head);

  if (wearsHijab) {
    const hijab = new THREE.Mesh(g.hijab, mat(scarfCol));
    hijab.scale.set(0.96, 1.12, 1.02);
    hijab.position.set(0, 1.64, -0.015);
    hijab.rotation.x = -0.18;
    inner.add(hijab);
  } else {
    const hair = new THREE.Mesh(g.hair, mat(pick(HAIR)));
    hair.scale.set(0.95, 1.1, 1.0);
    hair.position.set(0, 1.65, -0.01);
    hair.rotation.x = -0.14;
    inner.add(hair);
  }

  const legs = [];
  const arms = [];
  if (female) {
    // Modest full-length Shalwar Kameez + draped Dupatta
    const kameez = new THREE.Mesh(g.kameez, mat(shirtCol));
    kameez.position.y = 0.78;
    inner.add(kameez);
    const scarf = new THREE.Mesh(g.dupatta, mat(scarfCol));
    scarf.rotation.x = Math.PI / 2;
    scarf.scale.set(1.12, 0.82, 1);
    scarf.position.y = 1.43;
    inner.add(scarf);
  } else if (wearsPanjabi) {
    // Traditional Bangladeshi Panjabi kurta
    const kurta = new THREE.Mesh(g.panjabi, mat(shirtCol));
    kurta.position.y = 0.88;
    inner.add(kurta);
  }

  const shoeMat = mat(0x18181b);
  [-1, 1].forEach((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.088, 0.8, 0);
    // Modest full-length shalwar / trousers for ALL pedestrians (zero bare legs!)
    const leg = new THREE.Mesh(g.leg, mat(bottomCol));
    leg.position.y = -0.37;
    const shoe = new THREE.Mesh(g.shoe, shoeMat);
    shoe.position.set(0, -0.74, 0.035);
    hip.add(leg, shoe);
    inner.add(hip);
    legs.push(hip);

    const sh = new THREE.Group();
    sh.position.set(s * 0.228, 1.4, 0);
    const arm = new THREE.Mesh(g.arm, mat(shirtCol));
    arm.position.y = -0.24;
    const hand = new THREE.Mesh(g.hand, skin);
    hand.position.y = -0.49;
    sh.add(arm, hand);
    inner.add(sh);
    arms.push(sh);
  });

  root.userData = { inner, legs, arms };
  return root;
}

export class PedestrianManager {
  constructor(scene, city, queryColliders, count = 34) {
    this.scene = scene;
    this.city = city;
    this.query = queryColliders;
    this.peds = [];
    this.dropTimer = 6;
    for (let i = 0; i < count; i++) {
      const mesh = buildPedMesh();
      scene.add(mesh);
      const ped = {
        mesh,
        inner: mesh.userData.inner,
        legs: mesh.userData.legs,
        arms: mesh.userData.arms,
        x: 0, z: 0, y: 0,
        heading: 0,
        speed: 1.3 + Math.random() * 0.5,
        state: 'walk',
        timer: 2 + Math.random() * 6,
        phase: Math.random() * 6.28,
        fall: 0,
        vx: 0, vz: 0,
        radius: 0.4,
      };
      this.peds.push(ped);
      this._relocate(ped, { x: 0, z: -260 }, 30, 160);
    }
  }

  _roadHalf(axis, line) {
    const tbl = axis === 'x' ? this.city.roadWidths.x : this.city.roadWidths.z;
    return (tbl[String(line)] || 20) / 2;
  }

  _nearest(val, list) {
    let best = list[0];
    let bd = Infinity;
    for (let i = 0; i < list.length; i++) {
      const d = Math.abs(list[i] - val);
      if (d < bd) { bd = d; best = list[i]; }
    }
    return best;
  }

  _relocate(ped, focus, minD = 40, maxD = 200) {
    const alongX = Math.random() < 0.5;
    const side = Math.random() < 0.5 ? 1 : -1;
    const along = (minD + Math.random() * (maxD - minD)) * (Math.random() < 0.5 ? 1 : -1);
    if (alongX) {
      const line = this._nearest(focus.z + (Math.random() - 0.5) * 300, this.city.roadGridZ);
      ped.x = focus.x + along;
      ped.z = line + side * (this._roadHalf('z', line) + 2.6);
      ped.heading = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      const line = this._nearest(focus.x + (Math.random() - 0.5) * 300, this.city.roadGridX);
      ped.z = focus.z + along;
      ped.x = line + side * (this._roadHalf('x', line) + 2.6);
      ped.heading = Math.random() < 0.5 ? 0 : Math.PI;
    }
    ped.y = 0;
    this._revive(ped);
  }

  _revive(ped) {
    ped.state = 'walk';
    ped.hp = 2;
    ped.fall = 0;
    ped.vx = 0;
    ped.vz = 0;
    ped.timer = 3 + Math.random() * 6;
    ped.inner.rotation.x = 0;
    ped.inner.position.y = 0;
    ped.mesh.visible = true;
  }

  getAlive() {
    return this.peds.filter((p) => p.state !== 'dead');
  }

  // Ray vs standing pedestrian capsules. Returns nearest hit {ped, t, point}.
  raycast(ox, oy, oz, dx, dy, dz, range) {
    let best = null;
    const l2 = dx * dx + dz * dz || 1e-6;
    for (const p of this.peds) {
      if (p.state === 'dead' || p.state === 'down') continue;
      const px = p.x - ox;
      const pz = p.z - oz;
      const t = (px * dx + pz * dz) / l2;
      if (t < 0 || t > range) continue;
      const cx = ox + dx * t;
      const cz = oz + dz * t;
      if (Math.hypot(cx - p.x, cz - p.z) > 0.5) continue;
      const hy = oy + dy * t;
      if (hy < p.y - 0.05 || hy > p.y + 1.85) continue;
      if (!best || t < best.t) best = { ped: p, t, point: { x: cx, y: hy, z: cz } };
    }
    return best;
  }

  kill(ped, dirX, dirZ) {
    ped.state = 'dead';
    ped.timer = 9;
    ped.fall = 0;
    ped.vx = dirX * 2.4;
    ped.vz = dirZ * 2.4;
  }

  punch(ped, dirX, dirZ, attackerPos) {
    ped.hp = (ped.hp ?? 2) - 1;
    ped.vx = dirX * 3.8;
    ped.vz = dirZ * 3.8;
    if (ped.hp <= 0) {
      ped.state = 'down';
      ped.timer = 5.5;
      ped.fall = 0;
      return 'knockdown';
    }
    // 45% of tough street NPCs square up and fight back like GTA!
    if (Math.random() < 0.45) {
      ped.state = 'fight';
      ped.timer = 9;
      ped.fightCool = 0.6;
      return 'fight';
    }
    this._flee(ped, attackerPos.x, attackerPos.z);
    return 'flee';
  }

  alertNear(x, z, radius) {
    for (const p of this.peds) {
      if (p.state !== 'walk') continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < radius) this._flee(p, x, z);
    }
  }

  _flee(p, fx, fz) {
    p.state = 'flee';
    p.timer = 5 + Math.random() * 3;
    p.heading = Math.atan2(p.x - fx, p.z - fz) + (Math.random() - 0.5) * 0.6;
  }

  _farthest(focus) {
    let best = null;
    let bd = -1;
    for (const p of this.peds) {
      if (p.state === 'dead' || p.state === 'down') continue;
      const d = Math.hypot(p.x - focus.x, p.z - focus.z);
      if (d > bd) { bd = d; best = p; }
    }
    return best;
  }

  // Driver is pulled out of a hijacked vehicle and runs away
  spawnEjected(x, z, rotY, focus) {
    const ped = this._farthest(focus || { x, z });
    if (!ped) return;
    ped.x = x + Math.cos(rotY) * 2.0;
    ped.z = z - Math.sin(rotY) * 2.0;
    ped.y = 0;
    this._revive(ped);
    this._flee(ped, x, z);
    ped.timer = 7;
  }

  _dropPassengers(dt, focus, traffic) {
    this.dropTimer -= dt;
    if (this.dropTimer > 0 || !traffic) return;
    this.dropTimer = 6 + Math.random() * 8;
    const types = ['cng', 'bus', 'car', 'leguna', 'suv'];
    const cands = traffic.filter((v) => {
      if (!v.mesh.visible || v.speed > 0.7 || !types.includes(v.type)) return false;
      const d = Math.hypot(v.mesh.position.x - focus.x, v.mesh.position.z - focus.z);
      return d > 12 && d < 120;
    });
    if (!cands.length) return;
    const v = cands[Math.floor(Math.random() * cands.length)];
    const ped = this._farthest(focus);
    if (!ped) return;
    const r = v.mesh.rotation.y;
    const off = (v.hw || 1) + 0.8;
    ped.x = v.mesh.position.x + Math.cos(r) * off;
    ped.z = v.mesh.position.z - Math.sin(r) * off;
    ped.y = 0;
    this._revive(ped);
    ped.heading = Math.atan2(Math.cos(r), -Math.sin(r));
  }

  _blocked(x, z) {
    const near = this.query(x, z, 1.4);
    for (let i = 0; i < near.length; i++) {
      const c = near[i];
      if (c.kind === 'water') {
        if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true;
        continue;
      }
      if (x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4) return true;
    }
    return false;
  }

  update(dt, focus, opts = {}) {
    const { player = null, inVehicle = false, armed = false, traffic = null, onEvent = null } = opts;
    this._dropPassengers(dt, focus, traffic);

    for (const p of this.peds) {
      const dist = Math.hypot(p.x - focus.x, p.z - focus.z);
      if (dist > 280 && p.state !== 'down') {
        this._relocate(p, focus, 60, 220);
        continue;
      }

      if (p.state === 'walk' || p.state === 'flee' || p.state === 'shop' || p.state === 'fight') {
        if (armed && (p.state === 'walk' || p.state === 'shop') && dist < 16) this._flee(p, focus.x, focus.z);
        if (p.state === 'fight') {
          // Tough Dhaka street NPC fights back!
          if (inVehicle || dist > 26) {
            p.state = 'walk';
            p.timer = 4;
          } else {
            p.heading = Math.atan2(focus.x - p.x, focus.z - p.z);
            p.phase += dt * 9.5;
            if (dist > 1.75) {
              const spd = 3.9;
              const nx = p.x + Math.sin(p.heading) * spd * dt;
              const nz = p.z + Math.cos(p.heading) * spd * dt;
              if (!this._blocked(nx, nz)) { p.x = nx; p.z = nz; }
              const sw = Math.sin(p.phase) * 0.72;
              p.legs[0].rotation.x = sw;
              p.legs[1].rotation.x = -sw;
              p.arms[0].rotation.x = -0.9 + sw * 0.4;
              p.arms[1].rotation.x = -0.9 - sw * 0.4;
            } else {
              p.legs[0].rotation.x *= 0.85;
              p.legs[1].rotation.x *= 0.85;
              p.fightCool = (p.fightCool || 0) - dt;
              const punchSw = Math.sin(p.phase * 1.4);
              p.arms[0].rotation.x = -1.35 + punchSw * 0.45;
              p.arms[1].rotation.x = -1.1 - punchSw * 0.45;
              if (p.fightCool <= 0) {
                p.fightCool = 1.05;
                if (onEvent) onEvent('pedPunchPlayer', p);
              }
            }
            p.timer -= dt;
            if (p.timer <= 0) p.state = 'walk';
          }
        } else if (p.state === 'shop') {
          // Living Dhaka shop/tea-stall patron gesturing & browsing calmly
          p.phase += dt * 2.6;
          p.legs[0].rotation.x *= 0.88;
          p.legs[1].rotation.x *= 0.88;
          p.arms[0].rotation.x = -0.35 + Math.sin(p.phase) * 0.22;
          p.arms[1].rotation.x = -0.25 + Math.cos(p.phase * 0.8) * 0.16;
          p.timer -= dt;
          if (p.timer <= 0) {
            p.state = 'walk';
            p.timer = 5 + Math.random() * 7;
          }
        } else {
          const spd = p.state === 'flee' ? 4.8 : p.speed;
          const nx = p.x + Math.sin(p.heading) * spd * dt;
          const nz = p.z + Math.cos(p.heading) * spd * dt;
          if (this._blocked(nx, nz)) {
            p.heading += Math.PI * (0.7 + Math.random() * 0.6);
          } else {
            p.x = nx;
            p.z = nz;
          }
          p.timer -= dt;
          if (p.timer <= 0) {
            if (p.state === 'flee') {
              p.state = 'walk';
              p.timer = 4 + Math.random() * 6;
            } else if (Math.random() < 0.26) {
              // Pause naturally at roadside shops/tea stalls like real Dhaka life!
              p.state = 'shop';
              p.timer = 3.5 + Math.random() * 4.5;
            } else {
              p.timer = 4 + Math.random() * 7;
              if (Math.random() < 0.35) p.heading += Math.PI;
            }
          }
          p.phase += dt * spd * 4.2;
          const sw = Math.sin(p.phase) * (p.state === 'flee' ? 0.9 : 0.5);
          p.legs[0].rotation.x = sw;
          p.legs[1].rotation.x = -sw;
          p.arms[0].rotation.x = -sw * 0.8;
          p.arms[1].rotation.x = sw * 0.8;
        }
        // face heading smoothly
        let d = p.heading - p.mesh.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        p.mesh.rotation.y += d * Math.min(1, dt * 8);
      } else {
        // down or dead: slide a little, fall flat
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.vx *= Math.max(0, 1 - 4 * dt);
        p.vz *= Math.max(0, 1 - 4 * dt);
        p.fall = Math.min(1, p.fall + dt * 3.2);
        p.inner.rotation.x = -Math.PI / 2 * 0.97 * p.fall;
        p.inner.position.y = 0.16 * p.fall;
        p.timer -= dt;
        if (p.timer <= 0) {
          if (p.state === 'down') {
            this._revive(p);
            this._flee(p, focus.x, focus.z);
          } else {
            this._relocate(p, focus, 80, 240);
          }
          continue;
        }
      }

      // Speeding player vehicle knocks pedestrians down
      if (player && inVehicle && p.state !== 'dead' && p.state !== 'down') {
        const spd = Math.abs(player.speed);
        if (spd > 4.5 && player.position.y < 2.5) {
          const ext = getVehicleHalfExtents(player.vehicleId);
          const hit = resolveCircleVsOBB(p.x, p.z, p.radius, player.position.x, player.position.z, player.rotY, ext.hw + 0.1, ext.hl + 0.1);
          if (hit) {
            p.x += hit.nx * hit.overlap;
            p.z += hit.nz * hit.overlap;
            const vl = Math.hypot(player.velocity.x, player.velocity.z) || 1;
            p.vx = (player.velocity.x / vl) * Math.min(14, spd * 0.7);
            p.vz = (player.velocity.z / vl) * Math.min(14, spd * 0.7);
            const killed = spd > 16;
            p.state = killed ? 'dead' : 'down';
            p.timer = killed ? 9 : 4.5;
            p.fall = 0;
            player.speed *= 0.97;
            if (onEvent) onEvent(killed ? 'killedByCar' : 'knockedByCar', p);
          }
        }
      }

      // Walking player cannot walk through pedestrians
      if (!inVehicle && p.state !== 'dead' && p.state !== 'down' && dist < 0.95) {
        const ax = (p.x - focus.x) / (dist || 1);
        const az = (p.z - focus.z) / (dist || 1);
        p.x += ax * (0.95 - dist) * 0.6;
        p.z += az * (0.95 - dist) * 0.6;
      }

      p.mesh.position.set(p.x, p.y, p.z);
    }
  }
}
