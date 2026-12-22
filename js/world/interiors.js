// V18 Enterable 3D Dhaka Interiors & Police Arrest Jail Cell System!
// 5 Walk-In Furnished 3D Spaces: Dhaka Super Shop, Corporate AC Office, Armory Gun Shop,
// Peaceful Mosque Interior, and Dhaka Police Station + Iron-Bar Jail Cell!
import * as THREE from 'three';

export const INTERIOR_PORTALS = [
  { id: 'armory', name: 'Dhaka Armory & Gun Shop', nameBn: 'ঢাকা আর্মরি ও ওয়েপন শপ', x: -234, z: -242, color: 0xf59e0b, action: 'Refill All 5 Weapons (FREE)' },
  { id: 'shop', name: 'Dhaka Super Shop & Cha', nameBn: 'ঢাকা সুপার শপ ও চা-দোকান', x: -162, z: -242, color: 0x10b981, action: 'Buy Dhaka Tea & Snacks (৳ 40)' },
  { id: 'police_jail', name: 'Dhaka Metro Police Station', nameBn: 'ঢাকা মেট্রো থানা ও জেলখানা', x: 26, z: -242, color: 0x3b82f6, action: 'Pay Bail / Clear Record (৳ 500)' },
  { id: 'office', name: 'Gulshan AC Corporate Office', nameBn: 'কর্পোরেট এসি অফিস', x: 240, z: -242, color: 0x38bdf8, action: 'Collect Executive Bonus (+৳ 500)' },
  { id: 'mosque', name: 'Baitul Aman Mosque Hall', nameBn: 'বায়তুল আমান মসজিদ (শান্তিময় অভ্যন্তর)', x: -292, z: -135, color: 0x34d399, action: 'Peaceful Prayer & Rest' },
  { id: 'airport_terminal', name: 'Shahjalal Airport Terminal 3', nameBn: 'হযরত শাহজালাল এয়ারপোর্ট টার্মিনাল ৩', x: 185, z: -2032, color: 0x38bdf8, action: 'Check-In & Boarding Pass (Free Refuel)' },
];

// Dedicated interior stage height (y = 60) with tight 0.25m camera near-plane so rooms render crystal clear!
export const STAGE_Y = 60;

function makeNpcFigure(shirtHex, pantHex) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xc28a65, roughness: 0.55 });
  const shirt = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.78 });
  const pant = new THREE.MeshStandardMaterial({ color: pantHex, roughness: 0.82 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.8 });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.18), pant);
  legs.position.y = 0.39;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 6, 10), shirt);
  torso.scale.set(1.05, 1, 0.68);
  torso.position.y = 1.06;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), skin);
  head.position.y = 1.54;
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), hair);
  hairM.position.set(0, 1.56, -0.01);
  g.add(legs, torso, head, hairM);
  return g;
}

export class InteriorManager {
  constructor(scene) {
    this.scene = scene;
    this.active = null; // null | portal object
    this.returnPos = new THREE.Vector3();
    this.returnRotY = 0;
    this.jailTimer = 0;
    this.isJailed = false;
    this.jailDoor = null;
    this.portalMarkers = [];

    // Glowing Street Doorway Portals across Dhaka!
    const ringGeo = new THREE.RingGeometry(1.15, 1.48, 28);
    const pillarGeo = new THREE.CylinderGeometry(1.25, 1.25, 2.6, 20, 1, true);
    INTERIOR_PORTALS.forEach((p) => {
      const grp = new THREE.Group();
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.1;
      const beam = new THREE.Mesh(pillarGeo, new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide, transparent: true, opacity: 0.14, depthWrite: false }));
      beam.position.y = 1.35;
      grp.add(ring, beam);
      grp.position.set(p.x, 0, p.z);
      scene.add(grp);
      this.portalMarkers.push({ portal: p, grp, ring });
    });

    // Build reusable 3D Interior Room Shell at (0, STAGE_Y, 0)
    this.roomGroup = new THREE.Group();
    this.roomGroup.position.set(0, STAGE_Y, 0);
    this.roomGroup.visible = false;
    scene.add(this.roomGroup);

    this.roomBounds = { minX: -7.2, maxX: 7.2, minZ: -6.2, maxZ: 6.2 };
    this.exitPoint = new THREE.Vector3(0, STAGE_Y, 5.4);
    this.counterPoint = new THREE.Vector3(0, STAGE_Y, -3.2);
  }

  _clearRoom() {
    while (this.roomGroup.children.length > 0) {
      this.roomGroup.remove(this.roomGroup.children[0]);
    }
    this.jailDoor = null;
  }

  _buildRoomFor(id) {
    this._clearRoom();
    const g = this.roomGroup;
    const isMosque = id === 'mosque';
    const isJail = id === 'police_jail';
    const isOffice = id === 'office';
    const isArmory = id === 'armory';

    // Warm, evenly-lit interior lighting (no dark or harsh shadows!)
    const amb = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
    const light1 = new THREE.PointLight(isMosque ? 0xfff3d6 : 0xffffff, 1.8, 28);
    light1.position.set(0, 4.1, 0);
    const light2 = new THREE.PointLight(isArmory ? 0xfbbf24 : isOffice ? 0xbae6fd : 0xfef3c7, 1.2, 22);
    light2.position.set(0, 3.6, -4);
    g.add(amb, light1, light2);

    // Floor, Ceiling, 4 Walls
    const floorCol = isMosque ? 0x0f5c46 : isOffice ? 0xd8dee6 : isJail ? 0x525861 : 0xcbd5e1;
    const wallCol = isMosque ? 0xf5f0e4 : isArmory ? 0x262d38 : isJail ? 0x94a3b8 : 0xeef2f6;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshStandardMaterial({ color: floorCol, roughness: isMosque ? 0.92 : 0.35 }));
    floor.rotation.x = -Math.PI / 2;
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 4.6;
    const wallMat = new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.72 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.4), wallMat);
    backWall.position.set(0, 2.4, -7.0);
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.4), wallMat);
    frontWall.position.set(0, 2.4, 7.0);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, 14), wallMat);
    leftWall.position.set(-8.0, 2.4, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, 14), wallMat);
    rightWall.position.set(8.0, 2.4, 0);
    g.add(floor, ceil, backWall, frontWall, leftWall, rightWall);

    // Wall-Mounted Split AC Unit (signature Dhaka office/shop/hall interior detail!)
    const acMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.46, 0.34), acMat);
    acUnit.position.set(-4.5, 3.65, -6.65);
    const acLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0x19d48b }));
    acLed.position.set(-3.8, 3.56, -6.46);
    g.add(acUnit, acLed);

    // Glowing Green Exit Doorway on Front Wall (z = +6.6)
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.7, 0.25), new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x0d9488, emissiveIntensity: 0.35 }));
    doorFrame.position.set(0, 1.35, 6.72);
    const exitRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 24), new THREE.MeshBasicMaterial({ color: 0x19d48b, side: THREE.DoubleSide }));
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(0, 0.04, 5.4);
    g.add(doorFrame, exitRing);

    // Interior-Specific Furnishing & Living NPCs!
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.65, roughness: 0.3 });

    if (id === 'shop') {
      // Dhaka Super Shop & Tea Counter + Stocked Shelves + Shopkeeper + 2 Shoppers!
      const counter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.12, 1.0), woodMat);
      counter.position.set(0, 0.56, -4.4);
      g.add(counter);
      const keeper = makeNpcFigure(0x047857, 0x1e293b);
      keeper.position.set(0, 0, -5.5);
      g.add(keeper);
      // Grocery shelves on left & right walls with colorful product boxes
      [-5.8, 5.8].forEach((sx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 6.8), darkMat);
        shelf.position.set(sx, 1.2, -0.8);
        g.add(shelf);
        [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6].forEach((col, ci) => {
          const item = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.9), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
          item.position.set(sx + (sx > 0 ? -0.32 : 0.32), 0.75 + (ci % 3) * 0.65, -2.5 + ci * 1.4);
          g.add(item);
        });
      });
      const shopper1 = makeNpcFigure(0x1d4ed8, 0x334155);
      shopper1.position.set(-4.3, 0, -1.2);
      shopper1.rotation.y = -Math.PI / 2;
      const shopper2 = makeNpcFigure(0x7c3448, 0xe8dfd1);
      shopper2.position.set(4.3, 0, 0.8);
      shopper2.rotation.y = Math.PI / 2;
      g.add(shopper1, shopper2);
    } else if (id === 'office') {
      // Gulshan Corporate AC Office: Reception Desk + 4 Glass/Wood Workstations + Glowing Monitors + Staff!
      const rec = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.15, 0.95), darkMat);
      rec.position.set(0, 0.58, -4.5);
      g.add(rec);
      const recNpc = makeNpcFigure(0x1e3a5f, 0x0f172a);
      recNpc.position.set(0, 0, -5.5);
      g.add(recNpc);
      [[-4.4, -1.4], [4.4, -1.4], [-4.4, 2.2], [4.4, 2.2]].forEach(([dx, dz], idx) => {
        const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.82, 1.2), woodMat);
        desk.position.set(dx, 0.41, dz);
        const mon = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.52, 0.06), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        mon.position.set(dx, 1.12, dz - 0.25);
        g.add(desk, mon);
        if (idx < 2) {
          const worker = makeNpcFigure(0x334155, 0x111827);
          worker.position.set(dx, 0, dz + 0.85);
          worker.rotation.y = Math.PI;
          g.add(worker);
        }
      });
    } else if (id === 'armory') {
      // Dhaka Tactical Armory: Illuminated Weapon Display Wall + Tactical Counter + Dealer!
      const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.12, 1.0), darkMat);
      counter.position.set(0, 0.56, -4.2);
      const backBoard = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.4, 0.16), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }));
      backBoard.position.set(0, 2.2, -6.7);
      g.add(counter, backBoard);
      for (let i = 0; i < 5; i++) {
        const gunRack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.12), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 }));
        gunRack.position.set(-3.0 + i * 1.5, 2.25, -6.54);
        const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
        glowStrip.position.set(-3.0 + i * 1.5, 2.55, -6.58);
        g.add(gunRack, glowStrip);
      }
      const dealer = makeNpcFigure(0x36462b, 0x18181b);
      dealer.position.set(0, 0, -5.4);
      g.add(dealer);
    } else if (id === 'mosque') {
      // Peaceful Respectful Mosque Hall: Patterned Prayer Rows + Illuminated Marble Mihrab + Warm Chandelier!
      const mihrab = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3.6, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
      mihrab.position.set(0, 1.8, -6.65);
      const mihrabTrim = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.3), goldMat);
      mihrabTrim.position.set(0, 3.65, -6.55);
      const chandelier = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 8, 24), goldMat);
      chandelier.rotation.x = Math.PI / 2;
      chandelier.position.set(0, 3.7, -1.0);
      g.add(mihrab, mihrabTrim, chandelier);
      for (let rz = -4.5; rz <= 3.5; rz += 2.0) {
        const rowLine = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 0.08), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
        rowLine.rotation.x = -Math.PI / 2;
        rowLine.position.set(0, 0.03, rz);
        g.add(rowLine);
      }
    } else if (id === 'police_jail') {
      // Clean, Spacious Dhaka Metro Police Station + Properly Oriented Iron-Bar Jail Cell!
      const desk = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.08, 0.95), new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45 }));
      desk.position.set(3.4, 0.54, -3.8);
      const officer = makeNpcFigure(0x1d4ed8, 0x0f172a);
      officer.position.set(3.4, 0, -4.9);
      officer.rotation.y = 0; // Face toward player/exit cleanly
      g.add(desk, officer);

      // Clean bright iron-bar cell on the left side facing the exit door (+Z)
      const barMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
      const cellDoor = new THREE.Group();
      for (let bx = -7.0; bx <= -1.8; bx += 0.48) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 3.8, 8), barMat);
        bar.position.set(bx, 1.9, -1.6);
        cellDoor.add(bar);
      }
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.14, 0.14), barMat);
      topRail.position.set(-4.4, 3.75, -1.6);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.1, 0.1), barMat);
      midRail.position.set(-4.4, 1.45, -1.6);
      cellDoor.add(topRail, midRail);
      g.add(cellDoor);
      this.jailDoor = cellDoor;

      // Side partition bars
      for (let bz = -6.4; bz <= -1.6; bz += 0.48) {
        const sbar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 3.8, 8), barMat);
        sbar.position.set(-1.8, 1.9, bz);
        g.add(sbar);
      }
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 0.72), darkMat);
      bench.position.set(-5.0, 0.24, -5.6);
      g.add(bench);
    } else if (id === 'airport_terminal') {
      // Hazrat Shahjalal International Airport Terminal 3 Interior: Check-In Counters, Glowing Departures Board, Lounge Seating & Travelers!
      const desk = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.12, 1.0), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35 }));
      desk.position.set(0, 0.56, -4.4);
      const board = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.45, 0.14), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      board.position.set(0, 3.05, -6.65);
      const boardGlow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.15), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      boardGlow.position.set(0, 3.05, -6.56);
      g.add(desk, board, boardGlow);
      [-2.2, 2.2].forEach((ax) => {
        const agent = makeNpcFigure(0x047857, 0x0f172a);
        agent.position.set(ax, 0, -5.5);
        g.add(agent);
      });
      // Passenger lounge bench rows & waiting travelers
      [-4.2, 4.2].forEach((bx) => {
        const seatRow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.75), darkMat);
        seatRow.position.set(bx, 0.28, 0.6);
        g.add(seatRow);
      });
      const pax1 = makeNpcFigure(0x1d4ed8, 0x1e293b);
      pax1.position.set(-3.8, 0, 1.5);
      const pax2 = makeNpcFigure(0x7c3448, 0xe8dfd1);
      pax2.position.set(3.8, 0, 1.4);
      g.add(pax1, pax2);
    }
  }

  findNearPortal(pos) {
    if (this.active) return null;
    for (const p of INTERIOR_PORTALS) {
      if (Math.hypot(pos.x - p.x, pos.z - p.z) < 3.6) return p;
    }
    return null;
  }

  enter(portal, character, asJailed = false) {
    this.active = portal;
    this.isJailed = asJailed;
    this.jailTimer = asJailed ? 6.0 : 0;
    this.returnPos.set(portal.x, 0, portal.z + 4.5);
    this.returnRotY = 0;

    this._buildRoomFor(portal.id);
    this.roomGroup.visible = true;

    if (asJailed && portal.id === 'police_jail') {
      // Spawn cleanly facing outward (+Z) toward the cell bars & green exit door
      character.spawnAt(-4.4, STAGE_Y, -3.9, 0);
    } else {
      // Spawn facing cleanly inward (-Z) toward the furnished counter
      character.spawnAt(0, STAGE_Y, 4.2, Math.PI);
    }
  }

  releaseFromJail() {
    if (!this.isJailed) return;
    this.isJailed = false;
    this.jailTimer = 0;
    if (this.jailDoor) this.jailDoor.visible = false;
  }

  exit(character) {
    if (!this.active) return false;
    this.active = null;
    this.isJailed = false;
    this.jailTimer = 0;
    this.roomGroup.visible = false;
    character.spawnAt(this.returnPos.x, 0, this.returnPos.z, this.returnRotY);
    return true;
  }

  update(dt, character, onJailReleased) {
    const t = performance.now() * 0.003;
    for (const pm of this.portalMarkers) {
      pm.ring.scale.setScalar(1 + Math.sin(t + pm.portal.x) * 0.08);
    }
    if (!this.active) return null;

    if (this.isJailed) {
      this.jailTimer -= dt;
      // Keep character cleanly inside the jail cell until bail is paid or timer finishes!
      character.position.x = THREE.MathUtils.clamp(character.position.x, -7.1, -2.55);
      character.position.z = THREE.MathUtils.clamp(character.position.z, -6.1, -2.1);
      character.position.y = STAGE_Y;
      character.mesh.position.copy(character.position);
      if (this.jailTimer <= 0) {
        this.releaseFromJail();
        this.exit(character); // Automatically step straight back outside onto Dhaka Avenue (never stuck in jail!)
        if (onJailReleased) onJailReleased();
        return null;
      }
      return { inInterior: true, isJailed: true, jailSec: Math.max(0, Math.ceil(this.jailTimer)), portal: this.active };
    }

    // Clamp character smoothly inside room walls
    character.position.x = THREE.MathUtils.clamp(character.position.x, this.roomBounds.minX, this.roomBounds.maxX);
    character.position.z = THREE.MathUtils.clamp(character.position.z, this.roomBounds.minZ, this.roomBounds.maxZ);
    character.position.y = STAGE_Y;
    character.mesh.position.copy(character.position);

    const nearExit = Math.hypot(character.position.x - this.exitPoint.x, character.position.z - this.exitPoint.z) < 2.2;
    const nearCounter = Math.hypot(character.position.x - this.counterPoint.x, character.position.z - this.counterPoint.z) < 3.4;
    return { inInterior: true, isJailed: false, nearExit, nearCounter, portal: this.active };
  }
}
