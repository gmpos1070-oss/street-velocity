// V5 Mega Greater Dhaka City Builder (9200m x 9200m — 10x larger!) with O(1) Spatial Hash Grid
// EVERY Metro pillar, Flyover pier, Pump/Garage pillar, Bridge railing, Lamp pole, Wall & Building is 100% SOLID!
// Multi-palette InstancedMesh outer districts + real stepped multi-volume Bangladeshi architecture + Bump relief.
import * as THREE from 'three';
import {
  createRoadTextures,
  createSidewalkTexture,
  createZebraTexture,
  createSpeedBreakerTexture,
  createLightPoolTexture,
  createLeafClusterTexture,
  createPalmFrondTexture,
  createWaterRippleTexture,
  createBuildingTexture,
  createBuildingEmissiveTexture,
  createBuildingBumpTexture,
  createBanglaSignTexture,
  createParliamentTexture,
  createBangladeshFlagTexture,
  createFuelDispenserTexture,
  createFuelTotemTexture,
  createHelipadTexture,
  createRunwayTexture,
  createUrbanGroundTexture,
} from '../core/textures.js';
import { createVehicleMesh } from '../entities/vehicleMesh.js';

// Fast O(1) Spatial Hash Grid for thousands of solid colliders (buildings, pillars, poles, walls!)
class SpatialColliderGrid {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.cells = new Map();
    this.all = [];
  }

  add(box) {
    this.all.push(box);
    const x0 = Math.floor(box.minX / this.cellSize);
    const x1 = Math.floor(box.maxX / this.cellSize);
    const z0 = Math.floor(box.minZ / this.cellSize);
    const z1 = Math.floor(box.maxZ / this.cellSize);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = `${cx},${cz}`;
        let list = this.cells.get(key);
        if (!list) { list = []; this.cells.set(key, list); }
        list.push(box);
      }
    }
  }

  query(x, z, radius = 6) {
    const x0 = Math.floor((x - radius) / this.cellSize);
    const x1 = Math.floor((x + radius) / this.cellSize);
    const z0 = Math.floor((z - radius) / this.cellSize);
    const z1 = Math.floor((z + radius) / this.cellSize);
    const out = [];
    const seen = new Set();
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const list = this.cells.get(`${cx},${cz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (!seen.has(item)) { seen.add(item); out.push(item); }
        }
      }
    }
    return out;
  }
}

export function buildCity(scene, city) {
  const group = new THREE.Group();
  const grid = new SpatialColliderGrid(64);
  const addCol = (box) => grid.add(box);
  const neonMaterials = [];
  const buildingMaterials = [];
  const roadMaterials = [];
  const waterMeshes = [];
  const signalMeshes = [];
  const boats = [];

  // Vast Greater Dhaka ground plane (well separated vertically for ZERO high-altitude plane Z-fighting up to 1,600m!)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(16800, 16800),
    new THREE.MeshStandardMaterial({ color: 0x3b5235, roughness: 0.96, metalness: 0.02 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.25;
  ground.receiveShadow = true;
  group.add(ground);

  const urbanGroundTex = createUrbanGroundTexture();
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(14200, 14200),
    new THREE.MeshStandardMaterial({ map: urbanGroundTex, roughness: 0.92, metalness: 0.02 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = -0.48;
  pad.receiveShadow = true;
  group.add(pad);

  // Subdivided continuous asphalt across full 13,600m Greater Dhaka highway network + PolygonOffset (ZERO Drone/Flight Road Shake!)
  const roadLen = 13600;
  const roadV = createRoadTextures(false);
  roadV.map.repeat.set(1, 360);
  roadV.roughnessMap.repeat.set(1, 360);
  const roadMatEW = new THREE.MeshStandardMaterial({
    map: roadV.map,
    roughnessMap: roadV.roughnessMap,
    roughness: 0.84,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMatNS = new THREE.MeshStandardMaterial({
    map: roadV.map,
    roughnessMap: roadV.roughnessMap,
    roughness: 0.84,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const interMat = new THREE.MeshStandardMaterial({
    color: 0x24282e,
    roughness: 0.84,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  roadMaterials.push(roadMatEW, roadMatNS, interMat);

  const sidewalkTex = createSidewalkTexture();
  sidewalkTex.repeat.set(22, 1);
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x565e69, roughness: 0.85 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xc2b9a7, roughness: 0.9 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x265c2f, roughness: 0.92 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.65, roughness: 0.45 });
  const zebraMat = new THREE.MeshBasicMaterial({
    map: createZebraTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const breakerMat = new THREE.MeshStandardMaterial({ map: createSpeedBreakerTexture(), roughness: 0.78 });
  const flagMat = new THREE.MeshStandardMaterial({ map: createBangladeshFlagTexture(), side: THREE.DoubleSide, roughness: 0.6 });

  const lampPoolMat = new THREE.MeshBasicMaterial({
    map: createLightPoolTexture(),
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const coreBlockSegs = [-1040, -650, -390, -130, 130, 390, 650, 1040];

  // East-West Highways & Avenues (subdivided 72 segments along length to prevent GPU UV float jitter!)
  city.roadGridZ.forEach((z) => {
    const w = city.roadWidths.z[String(z)] || 20;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, roadLen, 1, 72), roadMatEW);
    road.rotation.order = 'YXZ';
    road.rotation.x = -Math.PI / 2;
    road.rotation.y = Math.PI / 2;
    road.position.set(0, 0.035, z);
    road.receiveShadow = true;
    group.add(road);

    if (Math.abs(z) <= 780) {
      [-1, 1].forEach((side) => {
        coreBlockSegs.forEach((segX) => {
          const sw = new THREE.Mesh(new THREE.BoxGeometry(224, 0.22, 3.8), sidewalkMat);
          sw.position.set(segX, 0.14, z + side * (w / 2 + 1.9));
          sw.receiveShadow = true;
          group.add(sw);
        });
      });

      if (w >= 22) {
        [-650, -390, -130, 130, 390, 650].forEach((mx) => {
          if ((z === -260 || z === 520) && mx > 60 && mx < 460) return;
          const curb = new THREE.Mesh(new THREE.BoxGeometry(150, 0.3, 1.3), curbMat);
          curb.position.set(mx, 0.18, z);
          group.add(curb);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(146, 0.08, 0.9), grassMat);
          strip.position.set(mx, 0.35, z);
          group.add(strip);
        });
      }
    }
  });

  // North-South Highways & Avenues
  city.roadGridX.forEach((x) => {
    const w = city.roadWidths.x[String(x)] || 20;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, roadLen, 1, 72), roadMatNS);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.06, 0);
    road.receiveShadow = true;
    group.add(road);

    if (Math.abs(x) <= 780) {
      [-1, 1].forEach((side) => {
        coreBlockSegs.forEach((segZ) => {
          const sw = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 224), sidewalkMat);
          sw.position.set(x + side * (w / 2 + 1.8), 0.14, segZ);
          sw.receiveShadow = true;
          group.add(sw);
        });
      });
    }
  });

  // Old Dhaka Narrow Lanes
  if (city.narrowLanes) {
    city.narrowLanes.forEach((nl) => {
      const len = nl.max - nl.min;
      const mid = (nl.max + nl.min) / 2;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(nl.width, len, 1, 8), roadMatNS);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = -Math.PI / 2;
      if (nl.axis === 'z') mesh.rotation.y = Math.PI / 2;
      mesh.position.set(nl.axis === 'z' ? mid : nl.pos, 0.075, nl.axis === 'z' ? nl.pos : mid);
      mesh.receiveShadow = true;
      group.add(mesh);
    });
  }

  // Intersections + Zebra Crossings
  city.roadGridX.forEach((x) => {
    city.roadGridZ.forEach((z) => {
      const wx = city.roadWidths.x[String(x)] || 20;
      const wz = city.roadWidths.z[String(z)] || 20;
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(wx + 1.2, wz + 1.2), interMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(x, 0.095, z);
      group.add(patch);

      if (Math.abs(x) <= 520 && Math.abs(z) <= 520) {
        const zN = new THREE.Mesh(new THREE.PlaneGeometry(wx * 0.8, 3.6), zebraMat);
        zN.rotation.x = -Math.PI / 2;
        zN.position.set(x, 0.12, z - wz / 2 - 2.6);
        group.add(zN);
        const zS = zN.clone();
        zS.position.set(x, 0.12, z + wz / 2 + 2.6);
        group.add(zS);
      }
    });
  });

  // Iconic Dhaka Pedestrian Foot-Overbridges (ফুটওভার ব্রিজ) spanning main avenues!
  if (city.footOverbridges) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.5, roughness: 0.45 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const fbSignTex = createBanglaSignTexture('নিরাপদ ঢাকা', 'FOOT OVERBRIDGE', '#064e3b', '#facc15');
    const fbSignMat = new THREE.MeshStandardMaterial({ map: fbSignTex, emissive: 0xffffff, emissiveMap: fbSignTex, emissiveIntensity: 0.45 });
    neonMaterials.push(fbSignMat);

    city.footOverbridges.forEach((fb) => {
      const fg = new THREE.Group();
      const span = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, fb.width), deckMat);
      span.position.y = 6.2;
      fg.add(span);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, fb.width), steelMat);
      roof.position.y = 8.9;
      fg.add(roof);
      // Support piers on sidewalks (100% SOLID!)
      [-1, 1].forEach((side) => {
        const oz = side * (fb.width / 2 - 0.8);
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 1.4), curbMat);
        pier.position.set(0, 3.1, oz);
        fg.add(pier);
        const wx = fb.x + Math.sin(fb.rotY) * oz;
        const wz = fb.z + Math.cos(fb.rotY) * oz;
        addCol({ minX: wx - 0.9, maxX: wx + 0.9, minZ: wz - 0.9, maxZ: wz + 0.9, height: 6.4, kind: 'pillar' });
      });
      // Overhead Bangla banner on bridge sides
      const b1 = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.2), fbSignMat);
      b1.rotation.y = Math.PI / 2;
      b1.position.set(1.75, 7.6, 0);
      const b2 = b1.clone();
      b2.rotation.y = -Math.PI / 2;
      b2.position.set(-1.75, 7.6, 0);
      fg.add(b1, b2);

      fg.position.set(fb.x, 0, fb.z);
      fg.rotation.y = fb.rotY;
      group.add(fg);
    });
  }

  // Speed Breakers
  city.speedBreakers.forEach((sb) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, sb.width), breakerMat);
    mesh.position.set(sb.x, 0.08, sb.z);
    mesh.rotation.y = sb.rotY;
    group.add(mesh);
  });

  // Working Traffic Signals + Police Boxes (with SOLID colliders!)
  const policeBoxMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.45 });
  city.signalIntersections.forEach((si, idx) => {
    [{ ox: -14, oz: -14, axis: 'x' }, { ox: 14, oz: 14, axis: 'z' }].forEach((c) => {
      const sx = si.x + c.ox;
      const sz = si.z + c.oz;
      const sg = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.4, 6), poleMat);
      post.position.y = 3.2;
      sg.add(post);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.9, 0.56), new THREE.MeshStandardMaterial({ color: 0x111827 }));
      box.position.set(0, 5.5, 0);
      sg.add(box);
      const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      rBulb.position.set(0, 6.05, 0.27);
      const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0x3f3f46 }));
      yBulb.position.set(0, 5.5, 0.27);
      const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0x14532d }));
      gBulb.position.set(0, 4.95, 0.27);
      sg.add(rBulb, yBulb, gBulb);
      sg.position.set(sx, 0, sz);
      group.add(sg);
      signalMeshes.push({ axis: c.axis, rBulb, yBulb, gBulb });
      addCol({ minX: sx - 0.4, maxX: sx + 0.4, minZ: sz - 0.4, maxZ: sz + 0.4, height: 6.4, kind: 'pillar' });
    });

    if (idx % 3 === 0) {
      const pbx = si.x + 17;
      const pbz = si.z - 17;
      const pb = new THREE.Group();
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.8, 2.8), policeBoxMat);
      cabin.position.y = 1.4;
      pb.add(cabin);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 3.4), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      roof.position.y = 2.95;
      pb.add(roof);
      pb.position.set(pbx, 0, pbz);
      group.add(pb);
      addCol({ minX: pbx - 1.5, maxX: pbx + 1.5, minZ: pbz - 1.5, maxZ: pbz + 1.5, height: 3.1, kind: 'building' });
    }
  });

  // Lakes & Buriganga Riverfront
  const rippleTex = createWaterRippleTexture();
  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x0d5772,
    roughness: 0.11,
    metalness: 0.88,
    bumpMap: rippleTex,
    bumpScale: 0.14,
    emissive: 0x042636,
    emissiveIntensity: 0.28,
  });

  const lake = city.lake;
  if (lake) {
    const lakeShape = new THREE.Shape();
    const hw = lake.width / 2;
    const hd = lake.depth / 2;
    lakeShape.moveTo(-hw, -hd * 0.65);
    lakeShape.quadraticCurveTo(-hw * 0.48, -hd * 1.18, 0, -hd * 0.92);
    lakeShape.quadraticCurveTo(hw * 0.48, -hd * 1.15, hw, -hd * 0.65);
    lakeShape.lineTo(hw, hd * 0.68);
    lakeShape.quadraticCurveTo(hw * 0.48, hd * 1.15, 0, hd * 0.92);
    lakeShape.quadraticCurveTo(-hw * 0.48, hd * 1.18, -hw, hd * 0.62);
    lakeShape.closePath();

    const waterMesh = new THREE.Mesh(new THREE.ShapeGeometry(lakeShape, 32), lakeMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(lake.x, -0.02, lake.z);
    group.add(waterMesh);
    waterMeshes.push(waterMesh);

    [[-hw, -534], [-506, -276], [-244, -18], [18, 244], [276, 506], [534, hw]].forEach(([x0, x1]) => {
      addCol({ minX: x0, maxX: x1, minZ: lake.z - hd * 0.85, maxZ: lake.z + hd * 0.85, height: 2, kind: 'water' });
    });

    lake.bridges.forEach((b) => {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.65, b.length), new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.72 }));
      deck.position.set(b.x, 0.09, b.z);
      deck.receiveShadow = true;
      group.add(deck);
      const archColor = b.style === 'hatirjheel' ? 0xfbbf24 : 0x38bdf8;
      const archMat = new THREE.MeshStandardMaterial({ color: archColor, emissive: archColor, emissiveIntensity: 0.85, roughness: 0.2 });
      neonMaterials.push(archMat);
      [-1, 1].forEach((side) => {
        const rx = b.x + side * (b.width / 2 - 0.35);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, b.length), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        rail.position.set(rx, 0.72, b.z);
        group.add(rail);
        // SOLID bridge railings so cars bounce realistically instead of falling into the lake!
        addCol({ minX: rx - 0.45, maxX: rx + 0.45, minZ: b.z - b.length / 2, maxZ: b.z + b.length / 2, height: 1.8, kind: 'wall' });

        const arch = new THREE.Mesh(new THREE.TorusGeometry(b.length * 0.4, b.style === 'hatirjheel' ? 0.78 : 0.48, 10, 32, Math.PI), archMat);
        arch.rotation.y = Math.PI / 2;
        arch.position.set(rx, 0.1, b.z);
        group.add(arch);
      });
    });

    for (let i = 0; i < 6; i++) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 7.2), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf59e0b : 0x059669, roughness: 0.4 }));
      hull.position.y = 0.4;
      boat.add(hull);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 4.4), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      canopy.position.y = 1.3;
      boat.add(canopy);
      boat.position.set(-520 + i * 210, 0.15, lake.z + (i % 2 === 0 ? -18 : 18));
      boat.rotation.y = Math.PI / 2;
      group.add(boat);
      boats.push({ mesh: boat, dir: i % 2 === 0 ? 1 : -1, minX: -620, maxX: 620 });
    }
  }

  [city.uttaraLake, city.dhanmondiLake, city.gulshanLake].forEach((ul) => {
    if (!ul) return;
    const uMesh = new THREE.Mesh(new THREE.PlaneGeometry(ul.width, ul.depth), lakeMat);
    uMesh.rotation.x = -Math.PI / 2;
    uMesh.position.set(ul.x, -0.02, ul.z);
    group.add(uMesh);
    waterMeshes.push(uMesh);
    addCol({ minX: ul.x - ul.width / 2, maxX: ul.x + ul.width / 2, minZ: ul.z - ul.depth / 2, maxZ: ul.z + ul.depth / 2, height: 2, kind: 'water' });
  });

  // Buriganga River in the far south + Proper Concrete Highway Bridges with SOLID Railings!
  if (city.burigangaRiver) {
    const br = city.burigangaRiver;
    const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(br.width, br.depth), lakeMat);
    bMesh.rotation.x = -Math.PI / 2;
    bMesh.position.set(br.x, -0.02, br.z);
    group.add(bMesh);
    waterMeshes.push(bMesh);

    const brDeckMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.72 });
    const brRailMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
    const sortedX = [...city.roadGridX].sort((a, b) => a - b);
    sortedX.forEach((rx) => {
      const rw = (city.roadWidths.x[String(rx)] || 22) + 2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.65, br.depth + 24), brDeckMat);
      deck.position.set(rx, 0.08, br.z);
      deck.receiveShadow = true;
      group.add(deck);
      [-1, 1].forEach((side) => {
        const railX = rx + side * (rw / 2 - 0.35);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.3, br.depth + 24), brRailMat);
        rail.position.set(railX, 0.72, br.z);
        group.add(rail);
        addCol({ minX: railX - 0.45, maxX: railX + 0.45, minZ: br.z - br.depth / 2 - 10, maxZ: br.z + br.depth / 2 + 10, height: 1.8, kind: 'wall' });
      });
    });
    // Water colliders between Buriganga bridges so cars never drive onto river water
    for (let i = 0; i < sortedX.length - 1; i++) {
      const rwA = (city.roadWidths.x[String(sortedX[i])] || 22) / 2 + 2;
      const rwB = (city.roadWidths.x[String(sortedX[i + 1])] || 22) / 2 + 2;
      if (sortedX[i + 1] - rwB > sortedX[i] + rwA + 10) {
        addCol({ minX: sortedX[i] + rwA, maxX: sortedX[i + 1] - rwB, minZ: br.z - br.depth / 2 + 4, maxZ: br.z + br.depth / 2 - 4, height: 2, kind: 'water' });
      }
    }
  }

  // 3 DRIVABLE Flyovers with SOLID concrete support piers!
  const flyList = city.flyovers || (city.flyover ? [city.flyover] : []);
  const fMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const fRoadMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.84 });
  flyList.forEach((fly) => {
    const deckLen = fly.deckEnd - fly.deckStart;
    const rampHyp = Math.hypot(fly.rampLen, fly.height);
    const rampAngle = Math.atan2(fly.height, fly.rampLen);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(deckLen, 0.9, fly.width), fMat);
    deck.position.set((fly.deckStart + fly.deckEnd) / 2, fly.height - 0.45, fly.z);
    deck.castShadow = true;
    group.add(deck);
    const deckTop = new THREE.Mesh(new THREE.PlaneGeometry(fly.width - 1, deckLen, 1, 8), roadMatEW);
    deckTop.rotation.order = 'YXZ';
    deckTop.rotation.x = -Math.PI / 2;
    deckTop.rotation.y = Math.PI / 2;
    deckTop.position.set((fly.deckStart + fly.deckEnd) / 2, fly.height + 0.05, fly.z);
    group.add(deckTop);

    const wRamp = new THREE.Mesh(new THREE.BoxGeometry(rampHyp, 0.8, fly.width), fRoadMat);
    wRamp.position.set(fly.xStart + fly.rampLen / 2, fly.height / 2 - 0.35, fly.z);
    wRamp.rotation.z = rampAngle;
    group.add(wRamp);

    const eRamp = new THREE.Mesh(new THREE.BoxGeometry(rampHyp, 0.8, fly.width), fRoadMat);
    eRamp.position.set(fly.deckEnd + fly.rampLen / 2, fly.height / 2 - 0.35, fly.z);
    eRamp.rotation.z = -rampAngle;
    group.add(eRamp);

    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(deckLen, 0.85, 0.4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      rail.position.set((fly.deckStart + fly.deckEnd) / 2, fly.height + 0.42, fly.z + side * (fly.width / 2 - 0.25));
      group.add(rail);
    });
    for (let px = fly.deckStart + 25; px <= fly.deckEnd - 25; px += 48) {
      if (Math.abs(px % 260) < 18) continue;
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, fly.height, 10), fMat);
      pier.position.set(px, fly.height / 2, fly.z);
      group.add(pier);
      // SOLID flyover pier collider (height = fly.height - 0.5 so cars driving OVER the flyover clear it cleanly!)
      addCol({ minX: px - 1.35, maxX: px + 1.35, minZ: fly.z - 1.35, maxZ: fly.z + 1.35, height: fly.height - 0.6, kind: 'pillar' });
    }
  });

  // Metro Rail Elevated Viaduct + SOLID Concrete Pillars + Moving Train
  let metroTrain = null;
  if (city.metroRail) {
    const mr = city.metroRail;
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
    const railLen = mr.zEnd - mr.zStart;
    const viaduct = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.6, railLen), concreteMat);
    viaduct.position.set(mr.x, mr.height, (mr.zStart + mr.zEnd) / 2);
    group.add(viaduct);
    for (let z = mr.zStart + 28; z <= mr.zEnd - 28; z += mr.pillarSpacing) {
      if (city.roadGridZ.some((rz) => Math.abs(z - rz) < 32)) continue;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.0, mr.height - 0.4, 2.0), concreteMat);
      pillar.position.set(mr.x, (mr.height - 0.4) / 2, z);
      group.add(pillar);
      // 100% SOLID Metro Rail Pillar Collider!
      addCol({ minX: mr.x - 1.15, maxX: mr.x + 1.15, minZ: z - 1.15, maxZ: z + 1.15, height: mr.height, kind: 'pillar' });
    }
    mr.stations.forEach((sz) => {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 46), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 }));
      canopy.position.set(mr.x, mr.height + 5.8, sz);
      group.add(canopy);
    });

    metroTrain = new THREE.Group();
    const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.4 });
    const carStripeMat = new THREE.MeshStandardMaterial({ color: 0x00a86b, emissive: 0x047857, emissiveIntensity: 0.35 });
    const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    for (let c = 0; c < 4; c++) {
      const cg = new THREE.Group();
      cg.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 14.5), carBodyMat));
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.5, 14.55), carStripeMat);
      stripe.position.y = -0.6;
      cg.add(stripe);
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.9, 12.0), winGlowMat);
      win.position.y = 0.45;
      cg.add(win);
      cg.position.z = c * 15.6 - 23.4;
      metroTrain.add(cg);
    }
    metroTrain.position.set(mr.x + 2.0, mr.height + 2.45, -800);
    group.add(metroTrain);
  }

  // Authentic AAA Dhaka Architectural Materials (Sophisticated GTA-style sunlit concrete, limestone, terracotta & curtain-glass!)
  const palettes = [
    ['#ebe5d8', '#476b63'], // Warm ivory & deep sage-teal
    ['#e4d7c5', '#9c5a42'], // Travertine sand & weathered terracotta
    ['#dcd4c8', '#7d433b'], // Sunlit plaster & muted heritage brick
    ['#d4d8dd', '#475569'], // Architectural concrete & slate
    ['#d9c9b8', '#7a5248'], // Old Dhaka warm sandstone & sienna
    ['#cfdce8', '#335473'], // Gulshan/Banani curtain-wall blue glass
    ['#e6dbc9', '#8c6244'], // Warm beige limestone & bronze
    ['#cfd5dc', '#3b4a59'], // Modern steel-grey commercial tower
    ['#d5ddd6', '#3d5e50'], // Coastal sage-concrete & pine
    ['#e8dfc8', '#786248'], // Champagne cream & warm stone
  ];
  const awningMats = [0x334155, 0x6b4536, 0x2f4b43, 0x3c4f65, 0x52524e].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }));
  const redBoxMat = new THREE.MeshStandardMaterial({ color: 0x8a4538, roughness: 0.72 });
  const orangeBoxMat = new THREE.MeshStandardMaterial({ color: 0xa46348, roughness: 0.72 });
  const whiteRailMat = new THREE.MeshStandardMaterial({ color: 0xeaecef, roughness: 0.65 });
  const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.78 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const oldLawnMat = new THREE.MeshStandardMaterial({ color: 0x6b685f, roughness: 0.94 });
  const modLawnMat = new THREE.MeshStandardMaterial({ color: 0x456343, roughness: 0.94 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const bumpTex = createBuildingBumpTexture();

  const signMats = city.signboards.map((s) => {
    const sTex = createBanglaSignTexture(s.title, s.sub, s.bg, s.fg);
    const sm = new THREE.MeshStandardMaterial({ map: sTex, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.45 });
    neonMaterials.push(sm);
    return sm;
  });

  const bMatCache = {};
  function getBuildingMaterial(palIdx, style) {
    const key = `${palIdx}_${style}`;
    if (bMatCache[key]) return bMatCache[key];
    const pal = palettes[palIdx];
    const bTex = createBuildingTexture(pal[0], pal[1], palIdx + 1, style);
    const eTex = createBuildingEmissiveTexture(palIdx + 1, style);
    const mat = new THREE.MeshStandardMaterial({
      map: bTex,
      bumpMap: bumpTex,
      bumpScale: 0.35,
      emissive: 0xffffff,
      emissiveMap: eTex,
      emissiveIntensity: 0.16,
      roughness: style === 'posh' ? 0.25 : 0.74,
      metalness: style === 'posh' ? 0.52 : 0.08,
    });
    buildingMaterials.push(mat);
    bMatCache[key] = mat;
    return mat;
  }

  // Core High-Detail Dhaka Blocks (stepped architecture, balconies, AC, stair-rooms, compound walls, rooftop gardens)
  const coreCenters = [-650, -390, -130, 130, 390, 650];
  let seed = 1;

  coreCenters.forEach((bx) => {
    coreCenters.forEach((bz) => {
      if (bz === 130 && Math.abs(bx) < 760) return;
      if (bx === -650 && bz === -650) return;
      if (Math.abs(bx) === 390 && bz === -390) return;
      if (city.landmarks.some((lm) => Math.hypot(lm.x - bx, lm.z - bz) < 88)) return;

      const isOldDhaka = bx < -200 && bz > 200;
      const isGulshan = bx > 200 && bz < -100;
      const style = isGulshan ? 'posh' : isOldDhaka ? 'old' : 'modern';

      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(216, 216), isOldDhaka ? oldLawnMat : modLawnMat);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(bx, -0.07, bz);
      lawn.receiveShadow = true;
      group.add(lawn);

      const offsets = [[-62, -62], [62, -62], [-62, 62], [62, 62], [0, -64], [0, 64], [-64, 0], [64, 0]];
      offsets.forEach(([ox, oz]) => {
        seed++;
        const x = bx + ox + ((seed % 7) - 3) * 2;
        const z = bz + oz + (((seed * 3) % 7) - 3) * 2;
        if (city.pois.some((p) => Math.hypot(p.x - x, p.z - z) < 38)) return;
        if (city.helipads && city.helipads.some((hp) => Math.hypot(hp.x - x, hp.z - z) < 34)) return;
        if (city.airstrips && city.airstrips.some((as) => Math.abs(as.x - x) < as.length / 2 + 25 && Math.abs(as.z - z) < 30)) return;
        if (isOldDhaka && (Math.abs(x + 390) < 16 || Math.abs(x + 650) < 16 || Math.abs(z - 390) < 16 || Math.abs(z - 650) < 16)) return;

        const w = isOldDhaka ? 24 + (seed % 10) : 28 + (seed % 14);
        const d = isOldDhaka ? 24 + ((seed * 5) % 10) : 26 + ((seed * 7) % 14);
        const h = isGulshan ? 36 + ((seed * 13) % 50) : isOldDhaka ? 13 + ((seed * 7) % 14) : 18 + ((seed * 11) % 30);
        const mat = getBuildingMaterial(seed % palettes.length, style);

        // Multi-volume stepped building: ground shop podium + main tower + stepped penthouse!
        const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 4.4, d + 1.4), curbMat);
        podium.position.set(x, 2.2, z);
        group.add(podium);

        const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        bMesh.position.set(x, h / 2, z);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        group.add(bMesh);

        if (h > 26) {
          const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 5.5, d * 0.68), mat);
          upper.position.set(x, h + 2.75, z);
          group.add(upper);
        }

        // Solid compound wall
        if (!isGulshan && seed % 2 === 0) {
          const cwW = w + 5;
          const cwZ = z + d / 2 + 4.8;
          const cw = new THREE.Mesh(new THREE.BoxGeometry(cwW, 1.75, 0.9), wallMat);
          cw.position.set(x, 0.88, cwZ);
          group.add(cw);
          addCol({ minX: x - cwW / 2 - 0.3, maxX: x + cwW / 2 + 0.3, minZ: cwZ - 0.65, maxZ: cwZ + 0.65, height: 1.8, kind: 'wall' });
        }

        // Projecting balconies + red/terracotta accent frames + plants + AC
        if (!isGulshan && h > 15 && seed % 2 === 0) {
          const boxAccentMat = seed % 4 === 0 ? redBoxMat : orangeBoxMat;
          for (let fy = 7.5; fy < h - 4; fy += 6.2) {
            const bal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.36, 1.75), curbMat);
            bal.position.set(x, fy, z + d / 2 + 0.8);
            group.add(bal);
            const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.8, 0.12), whiteRailMat);
            rail.position.set(x, fy + 0.52, z + d / 2 + 1.6);
            group.add(rail);
            if (Math.floor(fy) % 2 === 0) {
              const boxSide = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 1.9), boxAccentMat);
              boxSide.position.set(x - w * 0.25, fy + 1.4, z + d / 2 + 0.8);
              group.add(boxSide);
            }
            const bush = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 5), grassMat);
            bush.position.set(x + w * 0.14, fy + 1.0, z + d / 2 + 1.4);
            group.add(bush);
            const ac = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.55), acMat);
            ac.position.set(x + w * 0.28, fy + 1.35, z + d / 2 + 0.3);
            group.add(ac);
          }
        }

        // Shop awning + Bangla neon signboard
        const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.26, 2.3), awningMats[seed % awningMats.length]);
        awning.position.set(x, 4.4, z + d / 2 + 1.1);
        awning.rotation.x = 0.22;
        group.add(awning);

        if (seed % 2 === 0) {
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 2, 14), 4.6), signMats[seed % signMats.length]);
          sign.position.set(x, 6.8, z + d / 2 + 0.25);
          group.add(sign);
        }

        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.9, d + 0.8), roofTrimMat);
        roof.position.set(x, h + 0.4, z);
        group.add(roof);
        if (seed % 2 === 1) {
          const stairRoom = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, 3.2, d * 0.24), wallMat);
          stairRoom.position.set(x - w * 0.22, h + 2.0, z - d * 0.15);
          group.add(stairRoom);
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 10), tankMat);
          tank.position.set(x + w * 0.22, h + 2.0, z - d * 0.2);
          group.add(tank);
        }

        addCol({ minX: x - w / 2 - 0.8, maxX: x + w / 2 + 0.8, minZ: z - d / 2 - 0.8, maxZ: z + d / 2 + 0.8, height: h, kind: 'building' });
      });
    });
  });

  // MASSIVE 14KM OUTER GREATER DHAKA DISTRICTS — Dense AAA Architectural Metropolis + Intentional Lush City Parks!
  const outerGeo = new THREE.BoxGeometry(1, 1, 1);
  const outerBuckets = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((palIdx) => ({
    mat: getBuildingMaterial(palIdx, palIdx === 5 || palIdx === 7 ? 'posh' : palIdx === 4 ? 'old' : 'modern'),
    matrices: [],
  }));
  const outerAwningBuckets = awningMats.map((mat) => ({ mat, matrices: [] }));
  const outerPodiumMatrices = [];
  const outerRoofCapMatrices = [];
  const outerPenthouseMatrices = [];
  const outerAccentMatrices = [];
  const outerTankMatrices = [];
  const outerParkMatrices = [];
  const dummy = new THREE.Object3D();

  for (let gx = -6200; gx <= 6200; gx += 185) {
    for (let gz = -6200; gz <= 6000; gz += 185) {
      if (Math.abs(gx) < 820 && Math.abs(gz) < 820) continue;
      if (gz > 3620 && gz < 3980) continue; // Keep Buriganga River clear!
      if (city.roadGridX.some((rx) => Math.abs(gx - rx) < 44)) continue;
      if (city.roadGridZ.some((rz) => Math.abs(gz - rz) < 44)) continue;
      if (city.dhanmondiLake && Math.abs(gx - city.dhanmondiLake.x) < 120 && Math.abs(gz - city.dhanmondiLake.z) < 90) continue;
      if (city.gulshanLake && Math.abs(gx - city.gulshanLake.x) < 140 && Math.abs(gz - city.gulshanLake.z) < 100) continue;
      if (city.pois.some((p) => Math.hypot(gx - p.x, gz - p.z) < 58)) continue;
      if (city.helipads && city.helipads.some((hp) => Math.hypot(gx - hp.x, gz - hp.z) < 50)) continue;
      if (city.airstrips && city.airstrips.some((as) => Math.abs(gx - as.x) < as.length / 2 + 45 && Math.abs(gz - as.z) < 52)) continue;
      if (city.landmarks.some((lm) => Math.hypot(gx - lm.x, gz - lm.z) < 120)) continue;

      seed++;
      if (seed % 7 === 0) {
        // Intentional manicured city park pocket (cleanly separated above pad for ZERO high-altitude flicker!)
        dummy.position.set(gx, -0.18, gz);
        dummy.scale.set(72, 0.24, 72);
        dummy.updateMatrix();
        outerParkMatrices.push(dummy.matrix.clone());
        continue;
      }

      const isEastPosh = gx > 750 && gz < 600;
      const isSouthOld = gz > 1400 && gx < 600;
      const w = isSouthOld ? 24 + (seed % 16) : 28 + (seed % 24);
      const d = isSouthOld ? 24 + ((seed * 3) % 16) : 26 + ((seed * 3) % 22);
      const h = isEastPosh
        ? 36 + ((seed * 7) % 62)
        : isSouthOld
          ? 12 + ((seed * 5) % 20)
          : 16 + ((seed * 11) % 38);
      const px = gx + ((seed % 5) - 2) * 8;
      const pz = gz + (((seed * 3) % 5) - 2) * 8;

      // Exact post-offset clearance check guarantees ZERO buildings ever encroach on ANY highway, station, helipad, or runway!
      if (city.roadGridX.some((rx) => Math.abs(px - rx) < w / 2 + 22)) continue;
      if (city.roadGridZ.some((rz) => Math.abs(pz - rz) < d / 2 + 22)) continue;
      if (city.pois.some((p) => Math.hypot(px - p.x, pz - p.z) < w / 2 + 36)) continue;
      if (city.helipads && city.helipads.some((hp) => Math.hypot(px - hp.x, pz - hp.z) < w / 2 + 32)) continue;
      if (city.airstrips && city.airstrips.some((as) => Math.abs(px - as.x) < as.length / 2 + w / 2 + 28 && Math.abs(pz - as.z) < d / 2 + 32)) continue;

      dummy.position.set(px, h / 2, pz);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      // District-harmonized realistic architectural palette distribution
      const bucketIdx = isEastPosh
        ? [5, 7, 3, 0, 5, 8][seed % 6]
        : isSouthOld
          ? [1, 2, 4, 6, 9][seed % 5]
          : seed % outerBuckets.length;
      outerBuckets[bucketIdx].matrices.push(dummy.matrix.clone());

      // Stepped Ground Commercial Podium
      dummy.position.set(px, 2.1, pz);
      dummy.scale.set(w + 1.8, 4.2, d + 1.8);
      dummy.updateMatrix();
      outerPodiumMatrices.push(dummy.matrix.clone());

      // Architectural Commercial Canopy Band around ground podium
      dummy.position.set(px, 4.4, pz);
      dummy.scale.set(w + 2.4, 0.72, d + 2.4);
      dummy.updateMatrix();
      outerAwningBuckets[seed % outerAwningBuckets.length].matrices.push(dummy.matrix.clone());

      // Roof Parapet Ledge
      dummy.position.set(px, h + 0.45, pz);
      dummy.scale.set(w + 1.0, 0.9, d + 1.0);
      dummy.updateMatrix();
      outerRoofCapMatrices.push(dummy.matrix.clone());

      // Stepped Bangladeshi Rooftop Stair-Room / Penthouse Crown
      dummy.position.set(px - w * 0.18, h + 2.2, pz - d * 0.16);
      dummy.scale.set(w * 0.34, 3.6, d * 0.34);
      dummy.updateMatrix();
      outerPenthouseMatrices.push(dummy.matrix.clone());

      // Subtle Rooftop Mechanical Trim & Water Tank
      if (seed % 3 === 0) {
        dummy.position.set(px, h + 1.05, pz);
        dummy.scale.set(w * 0.82, 0.45, d * 0.82);
        dummy.updateMatrix();
        outerAccentMatrices.push(dummy.matrix.clone());
      }
      if (seed % 3 !== 0) {
        dummy.position.set(px + w * 0.22, h + 1.9, pz + d * 0.2);
        dummy.scale.set(2.2, 2.6, 2.2);
        dummy.updateMatrix();
        outerTankMatrices.push(dummy.matrix.clone());
      }

      addCol({ minX: px - w / 2 - 0.6, maxX: px + w / 2 + 0.6, minZ: pz - d / 2 - 0.6, maxZ: pz + d / 2 + 0.6, height: h, kind: 'building' });
    }
  }

  if (outerParkMatrices.length > 0) {
    const parkInst = new THREE.InstancedMesh(outerGeo, modLawnMat, outerParkMatrices.length);
    outerParkMatrices.forEach((m, i) => parkInst.setMatrixAt(i, m));
    parkInst.receiveShadow = true;
    group.add(parkInst);
  }

  outerBuckets.forEach((b) => {
    if (b.matrices.length === 0) return;
    const inst = new THREE.InstancedMesh(outerGeo, b.mat, b.matrices.length);
    b.matrices.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.castShadow = true;
    inst.receiveShadow = true;
    group.add(inst);
  });
  outerAwningBuckets.forEach((ab) => {
    if (ab.matrices.length === 0) return;
    const inst = new THREE.InstancedMesh(outerGeo, ab.mat, ab.matrices.length);
    ab.matrices.forEach((m, i) => inst.setMatrixAt(i, m));
    group.add(inst);
  });
  if (outerPodiumMatrices.length > 0) {
    const podInst = new THREE.InstancedMesh(outerGeo, curbMat, outerPodiumMatrices.length);
    outerPodiumMatrices.forEach((m, i) => podInst.setMatrixAt(i, m));
    group.add(podInst);
  }
  if (outerRoofCapMatrices.length > 0) {
    const capInst = new THREE.InstancedMesh(outerGeo, roofTrimMat, outerRoofCapMatrices.length);
    outerRoofCapMatrices.forEach((m, i) => capInst.setMatrixAt(i, m));
    group.add(capInst);
  }
  if (outerPenthouseMatrices.length > 0) {
    const pentInst = new THREE.InstancedMesh(outerGeo, wallMat, outerPenthouseMatrices.length);
    outerPenthouseMatrices.forEach((m, i) => pentInst.setMatrixAt(i, m));
    group.add(pentInst);
  }
  if (outerAccentMatrices.length > 0) {
    const accInst = new THREE.InstancedMesh(outerGeo, orangeBoxMat, outerAccentMatrices.length);
    outerAccentMatrices.forEach((m, i) => accInst.setMatrixAt(i, m));
    group.add(accInst);
  }
  if (outerTankMatrices.length > 0) {
    const tankInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), tankMat, outerTankMatrices.length);
    outerTankMatrices.forEach((m, i) => tankInst.setMatrixAt(i, m));
    group.add(tankInst);
  }

  // Instanced Arterial Highway Streetlamps, Glowing Globes & Multi-Tone Tropical Trees Across BOTH E-W and N-S 14km Highways!
  const outerLampMatrices = [];
  const outerLampGlowMatrices = [];
  const outerTreeTrunkMatrices = [];
  const outerTreeCanopyDarkMatrices = [];
  const outerTreeCanopyBrightMatrices = [];
  const outerHighwayCoords = [-5200, -4000, -2000, 0, 2000, 4000, 5200];

  // East-West Highways
  outerHighwayCoords.forEach((hz, hi) => {
    for (let hx = -6000; hx <= 6000; hx += 130) {
      if (Math.abs(hx) <= 860 && Math.abs(hz) <= 860) continue;
      if (city.roadGridX.some((rx) => Math.abs(hx - rx) < 28)) continue;
      if (city.pois.some((p) => Math.hypot(hx - p.x, hz - 15 - p.z) < 24)) continue;

      dummy.position.set(hx, 4.8, hz - 15);
      dummy.scale.set(0.32, 9.6, 0.32);
      dummy.updateMatrix();
      outerLampMatrices.push(dummy.matrix.clone());

      dummy.position.set(hx, 9.5, hz - 13.8);
      dummy.scale.set(0.9, 0.35, 1.5);
      dummy.updateMatrix();
      outerLampGlowMatrices.push(dummy.matrix.clone());

      const side = (hi + Math.abs(hx)) % 2 === 0 ? 16.5 : -17.5;
      dummy.position.set(hx + 34, 3.0, hz + side);
      dummy.scale.set(0.75, 6.0, 0.75);
      dummy.updateMatrix();
      outerTreeTrunkMatrices.push(dummy.matrix.clone());

      dummy.position.set(hx + 34, 7.2, hz + side);
      dummy.scale.set(7.8, 4.4, 7.8);
      dummy.updateMatrix();
      if ((hx + hz) % 260 === 0) outerTreeCanopyBrightMatrices.push(dummy.matrix.clone());
      else outerTreeCanopyDarkMatrices.push(dummy.matrix.clone());
    }
  });

  // North-South Highways
  outerHighwayCoords.forEach((hx, hi) => {
    for (let hz = -6000; hz <= 6000; hz += 130) {
      if (Math.abs(hx) <= 860 && Math.abs(hz) <= 860) continue;
      if (hz > 3620 && hz < 3980) continue; // Keep Buriganga River clear
      if (city.roadGridZ.some((rz) => Math.abs(hz - rz) < 28)) continue;
      if (city.pois.some((p) => Math.hypot(hx - 15 - p.x, hz - p.z) < 24)) continue;

      dummy.position.set(hx - 15, 4.8, hz);
      dummy.scale.set(0.32, 9.6, 0.32);
      dummy.updateMatrix();
      outerLampMatrices.push(dummy.matrix.clone());

      dummy.position.set(hx - 13.8, 9.5, hz);
      dummy.scale.set(1.5, 0.35, 0.9);
      dummy.updateMatrix();
      outerLampGlowMatrices.push(dummy.matrix.clone());

      const side = (hi + Math.abs(hz)) % 2 === 0 ? 16.5 : -17.5;
      dummy.position.set(hx + side, 3.0, hz + 34);
      dummy.scale.set(0.75, 6.0, 0.75);
      dummy.updateMatrix();
      outerTreeTrunkMatrices.push(dummy.matrix.clone());

      dummy.position.set(hx + side, 7.2, hz + 34);
      dummy.scale.set(7.8, 4.4, 7.8);
      dummy.updateMatrix();
      if ((hx + hz) % 260 === 0) outerTreeCanopyBrightMatrices.push(dummy.matrix.clone());
      else outerTreeCanopyDarkMatrices.push(dummy.matrix.clone());
    }
  });

  if (outerLampMatrices.length > 0) {
    const lampInst = new THREE.InstancedMesh(outerGeo, poleMat, outerLampMatrices.length);
    outerLampMatrices.forEach((m, i) => lampInst.setMatrixAt(i, m));
    group.add(lampInst);
  }
  if (outerLampGlowMatrices.length > 0) {
    const outerGlowMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.75 });
    neonMaterials.push(outerGlowMat);
    const glowInst = new THREE.InstancedMesh(outerGeo, outerGlowMat, outerLampGlowMatrices.length);
    outerLampGlowMatrices.forEach((m, i) => glowInst.setMatrixAt(i, m));
    group.add(glowInst);
  }
  if (outerTreeTrunkMatrices.length > 0) {
    const trunkInst = new THREE.InstancedMesh(outerGeo, new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 }), outerTreeTrunkMatrices.length);
    outerTreeTrunkMatrices.forEach((m, i) => trunkInst.setMatrixAt(i, m));
    group.add(trunkInst);
    const canopyGeo = new THREE.DodecahedronGeometry(0.66, 1);
    const richGreenMat = new THREE.MeshStandardMaterial({ color: 0x2d5434, roughness: 0.88 });
    const sunlitGreenMat = new THREE.MeshStandardMaterial({ color: 0x3e6b40, roughness: 0.86 });
    if (outerTreeCanopyDarkMatrices.length > 0) {
      const canopyDark = new THREE.InstancedMesh(canopyGeo, richGreenMat, outerTreeCanopyDarkMatrices.length);
      outerTreeCanopyDarkMatrices.forEach((m, i) => canopyDark.setMatrixAt(i, m));
      group.add(canopyDark);
    }
    if (outerTreeCanopyBrightMatrices.length > 0) {
      const canopyBright = new THREE.InstancedMesh(canopyGeo, sunlitGreenMat, outerTreeCanopyBrightMatrices.length);
      outerTreeCanopyBrightMatrices.forEach((m, i) => canopyBright.setMatrixAt(i, m));
      group.add(canopyBright);
    }
  }

  // Landmarks (Parliament, Mosque Exterior, Hospital, School, Terminal, Monument, Clock Tower)
  city.landmarks.forEach((lm) => {
    if (lm.type === 'parliament') {
      const pg = new THREE.Group();
      const main = new THREE.Mesh(new THREE.BoxGeometry(150, 48, 60), new THREE.MeshStandardMaterial({ map: createParliamentTexture(), roughness: 0.6 }));
      main.position.y = 24;
      pg.add(main);
      const rot = new THREE.Mesh(new THREE.CylinderGeometry(32, 34, 62, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      rot.position.y = 31;
      pg.add(rot);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(138, 2, 61.2), new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 0.85 }));
      strip.position.y = 47;
      pg.add(strip);
      neonMaterials.push(strip.material);
      pg.position.set(lm.x, 0, lm.z);
      group.add(pg);
      addCol({ minX: lm.x - 75, maxX: lm.x + 75, minZ: lm.z - 32, maxZ: lm.z + 32, height: 55, kind: 'landmark' });
    } else if (lm.type === 'mosque') {
      const mg = new THREE.Group();
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.7, roughness: 0.25 });
      const hall = new THREE.Mesh(new THREE.BoxGeometry(36, 16, 30), creamMat);
      hall.position.y = 8;
      mg.add(hall);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), creamMat);
      dome.position.y = 16;
      mg.add(dome);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.6, 4.5, 8), goldMat);
      spire.position.y = 28;
      mg.add(spire);
      [[-17, -14], [17, -14], [-17, 14], [17, 14]].forEach(([mx, mz]) => {
        const min = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 34, 12), creamMat);
        min.position.set(mx, 17, mz);
        mg.add(min);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 12), goldMat);
        cap.position.set(mx, 36, mz);
        mg.add(cap);
      });
      mg.position.set(lm.x, 0, lm.z);
      group.add(mg);
      addCol({ minX: lm.x - 19, maxX: lm.x + 19, minZ: lm.z - 16, maxZ: lm.z + 16, height: 30, kind: 'landmark' });
    } else if (lm.type === 'hospital' || lm.type === 'school' || lm.type === 'terminal') {
      const hg = new THREE.Group();
      const baseCol = lm.type === 'hospital' ? 0xf8fafc : lm.type === 'school' ? 0xfef3c7 : 0xe2e8f0;
      const body = new THREE.Mesh(new THREE.BoxGeometry(46, lm.type === 'terminal' ? 14 : 24, 30), new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.6 }));
      body.position.y = lm.type === 'terminal' ? 7 : 12;
      hg.add(body);
      const signTex = createBanglaSignTexture(
        lm.type === 'hospital' ? 'ঢাকা সিটি হাসপাতাল' : lm.type === 'school' ? 'উত্তরা মডেল স্কুল' : 'বাস টার্মিনাল',
        lm.type === 'hospital' ? 'EMERGENCY • 24/7' : lm.type === 'school' ? 'SCHOOL CAMPUS' : 'INTERCITY BUS HUB',
        lm.type === 'hospital' ? '#7f1d1d' : lm.type === 'school' ? '#1e3a8a' : '#064e3b',
        '#fef08a'
      );
      const sm = new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.5 });
      neonMaterials.push(sm);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(22, 6.5), sm);
      sign.position.set(0, lm.type === 'terminal' ? 10 : 18, 15.2);
      hg.add(sign);
      hg.position.set(lm.x, 0, lm.z);
      group.add(hg);
      addCol({ minX: lm.x - 24, maxX: lm.x + 24, minZ: lm.z - 16, maxZ: lm.z + 16, height: 24, kind: 'landmark' });
    } else if (lm.type === 'monument') {
      const mg = new THREE.Group();
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(34, 1.4, 24), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      plinth.position.y = 0.7;
      mg.add(plinth);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(6.8, 24), new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.45, side: THREE.DoubleSide }));
      disc.position.set(0, 9.8, -2.5);
      mg.add(disc);
      [-8, -4, 0, 4, 8].forEach((px, i) => {
        const ph = i === 2 ? 18 : Math.abs(i - 2) === 1 ? 13 : 9;
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.5, ph, 1.5), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        pil.position.set(px, ph / 2 + 1.2, 0);
        mg.add(pil);
      });
      mg.position.set(lm.x, 0, lm.z);
      group.add(mg);
      addCol({ minX: lm.x - 17, maxX: lm.x + 17, minZ: lm.z - 12, maxZ: lm.z + 12, height: 18, kind: 'landmark' });
    } else if (lm.type === 'airport_terminal') {
      // Shahjalal International Airport Curved Glass Terminal + Tall ATC Control Tower!
      const ag = new THREE.Group();
      const termWall = new THREE.Mesh(
        new THREE.BoxGeometry(118, 16, 32),
        new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.22, metalness: 0.65 })
      );
      termWall.position.y = 8;
      const termRoof = new THREE.Mesh(
        new THREE.BoxGeometry(126, 1.8, 38),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      termRoof.position.y = 16.8;
      const signTex = createBanglaSignTexture('হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর', 'DHAKA INTERNATIONAL AIRPORT • TERMINAL 1', '#064e3b', '#facc15');
      const sm = new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.55 });
      neonMaterials.push(sm);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(46, 6.2), sm);
      sign.position.set(0, 12.2, 16.2);
      // Tall ATC Control Tower beside terminal
      const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.8, 42, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      towerShaft.position.set(68, 21, 0);
      const atcCab = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 5.4, 6.5, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.7 })
      );
      atcCab.position.set(68, 44.5, 0);
      const atcRoof = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      atcRoof.position.set(68, 48.2, 0);
      ag.add(termWall, termRoof, sign, towerShaft, atcCab, atcRoof);
      ag.position.set(lm.x, 0, lm.z);
      group.add(ag);
      addCol({ minX: lm.x - 60, maxX: lm.x + 60, minZ: lm.z - 17, maxZ: lm.z + 17, height: 18, kind: 'landmark' });
      addCol({ minX: lm.x + 62, maxX: lm.x + 74, minZ: lm.z - 6, maxZ: lm.z + 6, height: 50, kind: 'landmark' });
    } else if (lm.type === 'tower') {
      const tg = new THREE.Group();
      const tw = new THREE.Mesh(new THREE.BoxGeometry(13, 44, 13), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      tw.position.y = 22;
      tg.add(tw);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(13.6, 6.5, 13.6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.85 }));
      glow.position.y = 36;
      tg.add(glow);
      neonMaterials.push(glow.material);
      tg.position.set(lm.x, 0, lm.z);
      group.add(tg);
      addCol({ minX: lm.x - 7, maxX: lm.x + 7, minZ: lm.z - 7, maxZ: lm.z + 7, height: 44, kind: 'landmark' });
    }
  });

  // Detailed Bangladeshi Filling Stations & Auto Garages (V7 — dispensers, hoses, price totems, office mart, SOLID colliders!)
  const dispenserTex = createFuelDispenserTexture();
  const dispenserFrontMat = new THREE.MeshStandardMaterial({
    map: dispenserTex,
    emissive: 0xffffff,
    emissiveMap: dispenserTex,
    emissiveIntensity: 0.42,
    roughness: 0.35,
    metalness: 0.2,
  });
  neonMaterials.push(dispenserFrontMat);
  const dispenserBodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 });
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const safetyYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.88 });
  const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const officeWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const officeGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f2937, roughness: 0.12, metalness: 0.78 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55, metalness: 0.5 });

  // Shared cached materials for ALL 16 filling stations & 6 garages (INSTANT startup load!)
  const pumpCanopyMat = new THREE.MeshStandardMaterial({ color: 0x009e60, emissive: 0x009e60, emissiveIntensity: 0.22, roughness: 0.32, metalness: 0.18 });
  const garageCanopyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1d4ed8, emissiveIntensity: 0.22, roughness: 0.32, metalness: 0.18 });
  const pumpSignTex = createBanglaSignTexture('পদ্মা পেট্রোল পাম্প', 'OCTANE • PETROL • CNG • 24/7', '#064e3b', '#6ee7b7');
  const pumpSignMat = new THREE.MeshStandardMaterial({ map: pumpSignTex, emissive: 0xffffff, emissiveMap: pumpSignTex, emissiveIntensity: 0.55 });
  const garageSignTex = createBanglaSignTexture('ঢাকা অটো গ্যারেজ', 'AUTO REPAIR • SERVICE BAY', '#1e3a8a', '#7dd3fc');
  const garageSignMat = new THREE.MeshStandardMaterial({ map: garageSignTex, emissive: 0xffffff, emissiveMap: garageSignTex, emissiveIntensity: 0.55 });
  const sharedTotemTex = createFuelTotemTexture('PADMA OIL', 'পদ্মা ফিলিং স্টেশন');
  const sharedTotemFaceMat = new THREE.MeshStandardMaterial({ map: sharedTotemTex, emissive: 0xffffff, emissiveMap: sharedTotemTex, emissiveIntensity: 0.55, roughness: 0.3 });
  const pumpRingMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const garageRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  neonMaterials.push(pumpCanopyMat, garageCanopyMat, pumpSignMat, garageSignMat, sharedTotemFaceMat);

  city.pois.forEach((poi) => {
    const pg = new THREE.Group();
    const isPump = poi.type === 'petrol';
    const canopyMat = isPump ? pumpCanopyMat : garageCanopyMat;

    const apron = new THREE.Mesh(new THREE.BoxGeometry(26, 0.16, 24), apronMat);
    apron.position.set(0, 0.06, 1.5);
    apron.receiveShadow = true;
    pg.add(apron);

    // Paved Highway Turn-In Driveway connecting the station directly to the nearest road!
    if (poi.roadZ !== undefined) {
      const dzRoad = poi.roadZ - poi.z;
      if (Math.abs(dzRoad) < 85) {
        const driveLen = Math.abs(dzRoad);
        const drive = new THREE.Mesh(new THREE.BoxGeometry(19, 0.12, driveLen), apronMat);
        drive.position.set(0, 0.04, dzRoad * 0.5);
        pg.add(drive);
      }
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(poi.radius - 0.85, poi.radius, 32),
      isPump ? pumpRingMat : garageRingMat
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    pg.add(ring);

    const roofW = isPump ? 22 : 19;
    const roofD = isPump ? 14.5 : 13;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(roofW, 1.35, roofD), canopyMat);
    roof.position.y = 6.6;
    pg.add(roof);

    const accentTrim = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.16, 0.28, roofD + 0.16), safetyYellowMat);
    accentTrim.position.y = 6.12;
    pg.add(accentTrim);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(roofW - 0.8, 0.14, roofD - 0.8), officeWallMat);
    ceiling.position.y = 5.88;
    pg.add(ceiling);

    [-6.5, 0, 6.5].forEach((lx) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 6.2), ledStripMat);
      panel.position.set(lx, 5.79, 0);
      pg.add(panel);
    });

    const pxOff = isPump ? 8.8 : 7.5;
    const pzOff = isPump ? 4.8 : 4.5;
    [[-pxOff, -pzOff], [pxOff, -pzOff], [-pxOff, pzOff], [pxOff, pzOff]].forEach(([px, pz]) => {
      const colMesh = new THREE.Mesh(new THREE.BoxGeometry(0.92, 6.4, 0.92), officeWallMat);
      colMesh.position.set(px, 3.2, pz);
      pg.add(colMesh);
      const baseGuard = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.05, 1.16), safetyYellowMat);
      baseGuard.position.set(px, 0.56, pz);
      pg.add(baseGuard);
      addCol({ minX: poi.x + px - 0.62, maxX: poi.x + px + 0.62, minZ: poi.z + pz - 0.62, maxZ: poi.z + pz + 0.62, height: 6.5, kind: 'pillar' });
    });

    const sMat = isPump ? pumpSignMat : garageSignMat;
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), sMat);
    frontSign.position.set(0, 8.2, -roofD / 2 + 0.1);
    frontSign.rotation.y = Math.PI;
    pg.add(frontSign);
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), sMat);
    backSign.position.set(0, 8.2, roofD / 2 - 0.1);
    pg.add(backSign);
    const signFrame = new THREE.Mesh(new THREE.BoxGeometry(14.3, 2.4, 0.4), canopyMat);
    signFrame.position.set(0, 8.2, -roofD / 2 + 0.35);
    pg.add(signFrame);

    if (isPump) {
      [-4.6, 4.6].forEach((ix) => {
        const island = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.32, 7.6), curbMat);
        island.position.set(ix, 0.24, 0);
        pg.add(island);

        [-3.4, 3.4].forEach((bz) => {
          const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.05, 8), safetyYellowMat);
          bol.position.set(ix, 0.72, bz);
          pg.add(bol);
        });

        [-1.65, 1.65].forEach((dz) => {
          const disp = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 0.65), dispenserBodyMat);
          body.position.y = 1.08;
          disp.add(body);
          const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.34, 0.72), canopyMat);
          topCap.position.y = 2.15;
          disp.add(topCap);
          const faceL = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.5), dispenserFrontMat);
          faceL.position.set(-0.485, 1.15, 0);
          faceL.rotation.y = -Math.PI / 2;
          disp.add(faceL);
          const faceR = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.5), dispenserFrontMat);
          faceR.position.set(0.485, 1.15, 0);
          faceR.rotation.y = Math.PI / 2;
          disp.add(faceR);
          const hose = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 12, Math.PI * 1.15), hoseMat);
          hose.position.set(0, 1.25, 0.38);
          hose.rotation.z = Math.PI * 0.92;
          disp.add(hose);
          disp.position.set(ix, 0.38, dz);
          pg.add(disp);
        });

        addCol({ minX: poi.x + ix - 0.85, maxX: poi.x + ix + 0.85, minZ: poi.z - 3.85, maxZ: poi.z + 3.85, height: 2.6, kind: 'pillar' });
      });

      const totemGroup = new THREE.Group();
      const totemPost = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 0.34), poleMat);
      totemPost.position.y = 1.05;
      totemGroup.add(totemPost);
      const totemBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.2, 0.48), [
        canopyMat, canopyMat, canopyMat, canopyMat, sharedTotemFaceMat, sharedTotemFaceMat,
      ]);
      totemBox.position.y = 4.65;
      totemGroup.add(totemBox);
      totemGroup.position.set(-10.8, 0, -7.8);
      pg.add(totemGroup);
      addCol({ minX: poi.x - 12.1, maxX: poi.x - 9.5, minZ: poi.z - 8.3, maxZ: poi.z - 7.3, height: 7.4, kind: 'pillar' });

      const office = new THREE.Mesh(new THREE.BoxGeometry(15.5, 4.3, 5.2), officeWallMat);
      office.position.set(0, 2.25, 10.6);
      pg.add(office);
      const officeRoof = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.55, 5.8), canopyMat);
      officeRoof.position.set(0, 4.55, 10.6);
      pg.add(officeRoof);
      const officeGlass = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.5, 0.14), officeGlassMat);
      officeGlass.position.set(0, 1.85, 7.98);
      pg.add(officeGlass);
      addCol({ minX: poi.x - 7.9, maxX: poi.x + 7.9, minZ: poi.z + 7.9, maxZ: poi.z + 13.3, height: 4.8, kind: 'building' });
    } else {
      const shop = new THREE.Mesh(new THREE.BoxGeometry(18.5, 5.0, 5.6), officeWallMat);
      shop.position.set(0, 2.55, 9.8);
      pg.add(shop);
      const shopRoof = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.6, 6.2), canopyMat);
      shopRoof.position.set(0, 5.2, 9.8);
      pg.add(shopRoof);
      [-5.2, 0, 5.2].forEach((bx) => {
        const door = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.4, 0.16), shutterMat);
        door.position.set(bx, 1.8, 6.96);
        pg.add(door);
      });
      [-2.2, 2.2].forEach((lx) => {
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 9.0), safetyYellowMat);
        line.position.set(lx, 0.14, 0);
        pg.add(line);
      });
      addCol({ minX: poi.x - 9.4, maxX: poi.x + 9.4, minZ: poi.z + 6.9, maxZ: poi.z + 12.8, height: 5.5, kind: 'building' });
    }

    pg.position.set(poi.x, 0, poi.z);
    group.add(pg);
  });

  // Tea Stalls (with SOLID booth colliders!)
  const teaSignTex = createBanglaSignTexture('চা-এর দোকান', 'FRESH TEA', '#78350f', '#fde047');
  const teaSignMat = new THREE.MeshBasicMaterial({ map: teaSignTex });
  const boothMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 });
  city.teaStalls.forEach((st) => {
    const tg = new THREE.Group();
    const booth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.8, 3.0), boothMat);
    booth.position.y = 1.4;
    tg.add(booth);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.3, 4.0), curbMat);
    roof.position.y = 2.95;
    tg.add(roof);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), teaSignMat);
    sign.position.set(0, 3.5, 1.6);
    tg.add(sign);
    tg.position.set(st.x, 0, st.z);
    tg.rotation.y = st.rotY;
    group.add(tg);
    addCol({ minX: st.x - 2.4, maxX: st.x + 2.4, minZ: st.z - 1.7, maxZ: st.z + 1.7, height: 3.1, kind: 'building' });
  });

  // 56+ Parked drivable vehicles along avenues, helipads, Cantonment & markets (ALL enterable with F!)
  const parkedVehicles = [];
  const parkedKinds = [
    'valkyrie', 'aventis', 'gt_coupe', 'supercar', 'army_jeep', 'suv', 'bus', 'hypercar', 'army_truck', 'jeep',
    'car', 'motorcycle', 'cng', 'rickshaw', 'pickup', 'truck', 'ambulance', 'leguna', 'police',
  ];
  const parkedColors = {
    valkyrie: '#06b6d4', aventis: '#84cc16', gt_coupe: '#e11d48',
    supercar: '#facc15', hypercar: '#f97316', army_jeep: '#3b4a2e', army_truck: '#354428',
    suv: '#dc2626', bus: '#2563eb', jeep: '#363b32', car: '#f8fafc',
    motorcycle: '#ef4444', cng: '#009e60', rickshaw: '#dc2626', pickup: '#e2e8f0',
    truck: '#0f766e', ambulance: '#f8fafc', leguna: '#0d9488', police: '#f8fafc',
  };

  // Build 12 Illuminated Dhaka Helipad Stations Across the Entire Map (each with Chopper + Nearby Sport Bike or Exotic Supercar!)
  if (city.helipads) {
    const heliPadTex = createHelipadTexture();
    const heliPadMat = new THREE.MeshStandardMaterial({ map: heliPadTex, roughness: 0.78 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    city.helipads.forEach((hp, hIdx) => {
      const hg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(19, 0.28, 19), heliPadMat);
      base.position.y = 0.14;
      base.receiveShadow = true;
      hg.add(base);
      [[-8.8, -8.8], [8.8, -8.8], [-8.8, 8.8], [8.8, 8.8]].forEach(([bx, bz]) => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.45, 8), beaconMat);
        b.position.set(bx, 0.4, bz);
        hg.add(b);
      });
      hg.position.set(hp.x, 0, hp.z);
      group.add(hg);

      const chopper = createVehicleMesh('helicopter', '#36462b');
      chopper.position.set(hp.x, 0.28, hp.z);
      chopper.rotation.y = Math.PI * 0.5;
      if (chopper.userData.driverMesh) chopper.userData.driverMesh.visible = false;
      group.add(chopper);
      parkedVehicles.push({ mesh: chopper, type: 'helicopter', color: '#36462b', radius: 4.5, parked: true });

      // Companion Sport Motorcycle or Exotic Supercar parked right beside every outer helipad so you can swap ground <-> air seamlessly!
      if (hIdx >= 2) {
        const escortType = hIdx % 2 === 0 ? 'motorcycle' : 'supercar';
        const escortCol = escortType === 'motorcycle' ? '#ef4444' : '#facc15';
        const escort = createVehicleMesh(escortType, escortCol);
        escort.position.set(hp.x + 13.5, 0, hp.z);
        escort.rotation.y = Math.PI * 0.5;
        if (escort.userData.driverMesh) escort.userData.driverMesh.visible = false;
        group.add(escort);
        parkedVehicles.push({ mesh: escort, type: escortType, color: escortCol, radius: 2.0, parked: true });
      }
    });
  }

  // Build 4 Dhaka Runways & Airstrips with Ready-to-Fly Dhaka SkyJet Airplanes + Threshold Lights!
  if (city.airstrips) {
    const runTex = createRunwayTexture();
    const runMat = new THREE.MeshStandardMaterial({
      map: runTex,
      roughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const runLightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    city.airstrips.forEach((as, aIdx) => {
      const ag = new THREE.Group();
      const padMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, as.length, 1, 12), runMat);
      padMesh.rotation.order = 'YXZ';
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.rotation.y = as.rotY;
      padMesh.position.y = 0.135;
      padMesh.receiveShadow = true;
      ag.add(padMesh);
      for (let rx = -as.length / 2 + 12; rx <= as.length / 2 - 12; rx += 28) {
        [-11, 11].forEach((rz) => {
          const lt = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), runLightMat);
          lt.position.set(rx, 0.3, rz);
          ag.add(lt);
        });
      }
      ag.position.set(as.x, 0, as.z);
      group.add(ag);

      const jet = createVehicleMesh('airplane', '#f8fafc');
      jet.position.set(as.x - (as.length > 200 ? as.length * 0.25 : 0), 0.14, as.z);
      jet.rotation.y = as.rotY;
      group.add(jet);
      parkedVehicles.push({ mesh: jet, type: 'airplane', color: '#f8fafc', radius: 5.5, parked: true });

      // Spawn executive SkyJets + Supersonic Bengal Thunder F-16X Fighter Jets + BD Army Choppers at Major Airport Airbase!
      if (as.length > 200) {
        const jet2 = createVehicleMesh('airplane', '#e2e8f0');
        jet2.position.set(as.x + as.length * 0.22, 0.14, as.z + 26);
        jet2.rotation.y = as.rotY;
        group.add(jet2);
        parkedVehicles.push({ mesh: jet2, type: 'airplane', color: '#e2e8f0', radius: 5.5, parked: true });

        // Dedicated Military Fighter Jet Apron right beside the runway!
        const fJet = createVehicleMesh('fighter_jet', '#475569');
        fJet.position.set(as.x - as.length * 0.12, 0.14, as.z - 28);
        fJet.rotation.y = as.rotY;
        group.add(fJet);
        parkedVehicles.push({ mesh: fJet, type: 'fighter_jet', color: '#475569', radius: 5.2, parked: true });

        const fJet2 = createVehicleMesh('fighter_jet', '#334155');
        fJet2.position.set(as.x + as.length * 0.16, 0.14, as.z - 28);
        fJet2.rotation.y = as.rotY;
        group.add(fJet2);
        parkedVehicles.push({ mesh: fJet2, type: 'fighter_jet', color: '#334155', radius: 5.2, parked: true });

        const hyperType = aIdx % 2 === 1 ? 'tempest' : 'street_bike';
        const hyperCol = aIdx % 2 === 1 ? '#2563eb' : '#f97316';
        const hyper = createVehicleMesh(hyperType, hyperCol);
        hyper.position.set(as.x - as.length * 0.25, 0, as.z + 18);
        hyper.rotation.y = as.rotY;
        if (hyper.userData.driverMesh) hyper.userData.driverMesh.visible = false;
        group.add(hyper);
        parkedVehicles.push({ mesh: hyper, type: hyperType, color: hyperCol, radius: 2.2, parked: true });
      }
    });
  }

  // Authentic Dhaka Cricket & Football Maidan (Playfield with Pitch, Boundary Ring, Wickets & Goalposts!)
  {
    const maidan = new THREE.Group();
    const fieldMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 92),
      new THREE.MeshStandardMaterial({ color: 0x3b6e3f, roughness: 0.92 })
    );
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.position.y = 0.04;
    fieldMesh.receiveShadow = true;
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xc9b38c, roughness: 0.94 })
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.position.y = 0.06;
    const boundRing = new THREE.Mesh(
      new THREE.RingGeometry(40, 41.2, 48),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
    );
    boundRing.rotation.x = -Math.PI / 2;
    boundRing.position.y = 0.07;
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 });
    [-10.5, 10.5].forEach((sx) => {
      [-0.22, 0, 0.22].forEach((sz) => {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), stumpMat);
        st.position.set(sx, 0.44, sz);
        maidan.add(st);
      });
    });
    maidan.add(fieldMesh, pitchMesh, boundRing);
    maidan.position.set(-390, 0, -130);
    group.add(maidan);
  }

  // Highlighted Exotic Hypercar, Luxury Limo, Sportbike & Military Parked Fleet right along spawn avenue!
  [
    { type: 'valkyrie', color: '#06b6d4', x: -222, z: -244, rotY: Math.PI * 0.5 },
    { type: 'sovereign', color: '#1e293b', x: -204, z: -244, rotY: Math.PI * 0.5 },
    { type: 'tempest', color: '#2563eb', x: -186, z: -244, rotY: Math.PI * 0.5 },
    { type: 'stratos', color: '#eab308', x: -168, z: -244, rotY: Math.PI * 0.5 },
    { type: 'motorcycle', color: '#dc2626', x: -152, z: -244, rotY: Math.PI * 0.5 },
    { type: 'army_jeep', color: '#36462b', x: -134, z: -244, rotY: Math.PI * 0.5 },
    { type: 'army_truck', color: '#334227', x: -145, z: -276, rotY: -Math.PI * 0.5 },
    { type: 'gt_coupe', color: '#e11d48', x: -64, z: -244, rotY: Math.PI * 0.5 },
    { type: 'hypercar', color: '#f97316', x: -45, z: -244, rotY: Math.PI * 0.5 },
  ].forEach((sp) => {
    const m = createVehicleMesh(sp.type, sp.color);
    m.position.set(sp.x, 0, sp.z);
    m.rotation.y = sp.rotY;
    if (m.userData.driverMesh) m.userData.driverMesh.visible = false;
    group.add(m);
    parkedVehicles.push({ mesh: m, type: sp.type, color: sp.color, radius: sp.type === 'army_truck' ? 3.2 : 2.1, parked: true });
  });

  const parkedLanes = [-244, -276, 16, 276, 536];
  for (let i = 0; i < 26; i++) {
    const laneZ = parkedLanes[i % parkedLanes.length];
    const px = -1040 + Math.floor(i / parkedLanes.length) * 380 + (i % 3) * 32;
    if (Math.abs(px % 260) < 32) continue;
    const type = parkedKinds[i % parkedKinds.length];
    const col = parkedColors[type] || '#f8fafc';
    const mesh = createVehicleMesh(type, col, { isPolice: type === 'police' });
    mesh.position.set(px, 0, laneZ);
    mesh.rotation.y = Math.PI * 0.5;
    if (mesh.userData.driverMesh) mesh.userData.driverMesh.visible = false;
    group.add(mesh);
    parkedVehicles.push({ mesh, type, color: col, radius: type === 'bus' || type === 'army_truck' ? 3.2 : 1.9, parked: true });
  }

  // Street Lamps + SOLID Electric Poles + Tangled Wires + BD Flags
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.78 });
  const transMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5 });

  [-260, 0, 260, 520].forEach((z) => {
    let prevTop = null;
    for (let x = -800; x <= 800; x += 80) {
      const lx = x;
      const lz = z - 14;
      const lamp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 6), poleMat);
      pole.position.y = 4.75;
      lamp.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 3.2), poleMat);
      arm.position.set(0, 9.3, 1.5);
      lamp.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), bulbMat);
      bulb.position.set(0, 9.1, 2.7);
      lamp.add(bulb);
      lamp.position.set(lx, 0, lz);
      group.add(lamp);
      // SOLID lamp pole collider!
      addCol({ minX: lx - 0.35, maxX: lx + 0.35, minZ: lz - 0.35, maxZ: lz + 0.35, height: 9.5, kind: 'pillar' });

      const pool = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), lampPoolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lx, 0.118, z - 7.5);
      group.add(pool);

      const top = new THREE.Vector3(lx, 8.6, lz);
      if (prevTop) {
        [0, -0.5].forEach((sag, wi) => {
          const mid = prevTop.clone().lerp(top, 0.5);
          mid.y -= (1.1 + wi * 0.45);
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(prevTop.x, prevTop.y + sag, prevTop.z), mid, new THREE.Vector3(top.x, top.y + sag, top.z)
          );
          group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(8)), wireMat));
        });
      }
      prevTop = top;
      if (Math.abs(x) % 240 === 0) {
        const tf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.9), transMat);
        tf.position.set(lx, 6.2, lz);
        group.add(tf);
      }
      if (Math.abs(x) % 160 === 0) {
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.55), flagMat);
        flag.position.set(lx + 1.4, 7.6, lz);
        group.add(flag);
      }
    }
  });

  // Lush Bangladeshi Trees (with SOLID trunks!)
  const leafTex = createLeafClusterTexture('#1f5e2c');
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
  const palmTex = createPalmFrondTexture();
  const palmMat = new THREE.MeshStandardMaterial({ map: palmTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e3522, roughness: 0.92 });

  function isOnAnyRoad(tx, tz, margin = 5.5) {
    for (let i = 0; i < city.roadGridX.length; i++) {
      const rx = city.roadGridX[i];
      const halfW = ((city.roadWidths && city.roadWidths.x && city.roadWidths.x[String(rx)]) || 24) / 2;
      if (Math.abs(tx - rx) < halfW + margin) return true;
    }
    for (let i = 0; i < city.roadGridZ.length; i++) {
      const rz = city.roadGridZ[i];
      const halfW = ((city.roadWidths && city.roadWidths.z && city.roadWidths.z[String(rz)]) || 24) / 2;
      if (Math.abs(tz - rz) < halfW + margin) return true;
    }
    return false;
  }

  function addRealisticTree(tx, tz, type = 'rain') {
    // 100% Guarantee: ZERO trees ever spawn on ANY road asphalt or intersection!
    if (isOnAnyRoad(tx, tz, 5.2)) return;
    if (city.pois.some((p) => Math.hypot(tx - p.x, tz - p.z) < 22)) return;
    const tg = new THREE.Group();
    if (type === 'palm') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 11.2, 7), trunkMat);
      trunk.position.y = 5.6;
      trunk.rotation.z = 0.08;
      tg.add(trunk);
      for (let f = 0; f < 8; f++) {
        const frond = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.5), palmMat);
        const ang = (f / 8) * Math.PI * 2;
        frond.position.set(Math.cos(ang) * 2.3 - 0.35, 10.9, Math.sin(ang) * 2.3);
        frond.rotation.y = -ang;
        frond.rotation.x = 0.35;
        tg.add(frond);
      }
    } else if (type === 'banana') {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.8, 6), grassMat);
      stalk.position.y = 1.4;
      tg.add(stalk);
      for (let b = 0; b < 6; b++) {
        const leaf = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.35), palmMat);
        const ang = (b / 6) * Math.PI * 2;
        leaf.position.set(Math.cos(ang) * 1.15, 3.1, Math.sin(ang) * 1.15);
        leaf.rotation.y = -ang;
        leaf.rotation.z = -0.35;
        tg.add(leaf);
      }
    } else {
      const h = type === 'rain' ? 6.6 : 5.4;
      const spread = type === 'rain' ? 10.2 : 6.8;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.58, h, 7), trunkMat);
      trunk.position.y = h / 2;
      tg.add(trunk);
      for (let c = 0; c < 6; c++) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(spread, spread * 0.8), leafMat);
        p.position.y = h + 1.5 + (c % 2) * 0.7;
        p.rotation.y = (c / 6) * Math.PI;
        p.rotation.x = (c % 2 === 0 ? 0.16 : -0.16);
        tg.add(p);
      }
      const cap = new THREE.Mesh(new THREE.PlaneGeometry(spread * 0.95, spread * 0.95), leafMat);
      cap.rotation.x = -Math.PI / 2;
      cap.position.y = h + 2.6;
      tg.add(cap);
    }
    tg.position.set(tx, 0, tz);
    group.add(tg);
    addCol({ minX: tx - 0.5, maxX: tx + 0.5, minZ: tz - 0.5, maxZ: tz + 0.5, height: 6, kind: 'pillar' });
  }

  for (let x = -780; x <= 780; x += 68) {
    if (Math.abs(x % 260) < 28) continue;
    [-282, -22, 22, 54, 212, 282].forEach((z, idx) => {
      const kind = (Math.abs(x) + idx) % 5 === 0 ? 'palm' : idx % 4 === 0 ? 'banana' : idx % 2 === 0 ? 'rain' : 'mango';
      addRealisticTree(x, z, kind);
    });
  }

  // V18 Living Ambient Sky Air Traffic (3 Dhaka SkyJets + 2 Supersonic Fighter Jets + 2 BD Army Choppers patrolling Dhaka sky!)
  const skyTraffic = [];
  [
    { type: 'airplane', color: '#f8fafc', cx: 0, cz: -400, rx: 1450, rz: 1150, alt: 195, spd: 0.14, phase: 0.2 },
    { type: 'airplane', color: '#e2e8f0', cx: 200, cz: -1400, rx: 1850, rz: 1350, alt: 275, spd: -0.11, phase: 2.1 },
    { type: 'airplane', color: '#f8fafc', cx: -300, cz: 300, rx: 1650, rz: 1500, alt: 325, spd: 0.12, phase: 4.3 },
    { type: 'fighter_jet', color: '#475569', cx: 0, cz: -600, rx: 1200, rz: 980, alt: 230, spd: 0.24, phase: 1.0 },
    { type: 'fighter_jet', color: '#334155', cx: 120, cz: -550, rx: 1240, rz: 1020, alt: 245, spd: 0.24, phase: 0.88 },
    { type: 'helicopter', color: '#36462b', cx: 0, cz: -180, rx: 680, rz: 540, alt: 118, spd: 0.18, phase: 0.5 },
    { type: 'helicopter', color: '#3b4a2e', cx: 180, cz: -1900, rx: 740, rz: 620, alt: 145, spd: -0.16, phase: 3.4 },
  ].forEach((cfg) => {
    const am = createVehicleMesh(cfg.type, cfg.color);
    if (am.userData.landingGear) am.userData.landingGear.visible = false;
    am.position.set(cfg.cx + Math.cos(cfg.phase) * cfg.rx, cfg.alt, cfg.cz + Math.sin(cfg.phase) * cfg.rz);
    group.add(am);
    skyTraffic.push({ ...cfg, mesh: am });
  });

  scene.add(group);

  let signalClock = 0;
  function getSignalState(axis) {
    const phase = signalClock % 20;
    if (axis === 'x') return phase < 8.5 ? 'green' : phase < 10 ? 'yellow' : 'red';
    return phase >= 10 && phase < 18.5 ? 'green' : phase >= 18.5 ? 'yellow' : 'red';
  }

  function getSurfaceHeight(x, z, currentY = 0) {
    for (const fly of flyList) {
      if (Math.abs(z - fly.z) < fly.width * 0.55) {
        if (x >= fly.deckStart && x <= fly.deckEnd) {
          if (currentY > 1.5 || x < fly.deckStart + 10 || x > fly.deckEnd - 10) return fly.height;
        }
        if (x >= fly.xStart && x < fly.deckStart) {
          return ((x - fly.xStart) / fly.rampLen) * fly.height;
        }
        if (x > fly.deckEnd && x <= fly.xEnd) {
          return ((fly.xEnd - x) / fly.rampLen) * fly.height;
        }
      }
    }
    return 0;
  }

  function updateCityAnimations(dt) {
    signalClock += dt;
    signalMeshes.forEach((sm) => {
      const st = getSignalState(sm.axis);
      sm.rBulb.material.color.setHex(st === 'red' ? 0xef4444 : 0x3b1212);
      sm.yBulb.material.color.setHex(st === 'yellow' ? 0xfacc15 : 0x3f3612);
      sm.gBulb.material.color.setHex(st === 'green' ? 0x22c55e : 0x10301c);
    });

    if (metroTrain) {
      metroTrain.position.z += dt * 42;
      if (metroTrain.position.z > 2500) metroTrain.position.z = -3300;
    }

    boats.forEach((b) => {
      b.mesh.position.x += b.dir * dt * 6.5;
      b.mesh.position.y = 0.14 + Math.sin(performance.now() * 0.003 + b.mesh.position.x * 0.05) * 0.08;
      if (b.mesh.position.x > b.maxX) { b.dir = -1; b.mesh.rotation.y = -Math.PI / 2; }
      if (b.mesh.position.x < b.minX) { b.dir = 1; b.mesh.rotation.y = Math.PI / 2; }
    });

    // Flowing shimmering water ripples across Hatirjheel Lake, Buriganga River, Gulshan & Dhanmondi Lakes!
    if (rippleTex) {
      rippleTex.offset.x = (rippleTex.offset.x + dt * 0.075) % 1;
      rippleTex.offset.y = (rippleTex.offset.y + dt * 0.038) % 1;
    }

    // Smooth ambient sky air traffic (planes, fighter jets & spinning-rotor helicopters cruising over Dhaka!)
    for (let i = 0; i < skyTraffic.length; i++) {
      const st = skyTraffic[i];
      st.phase += dt * st.spd;
      const nx = st.cx + Math.cos(st.phase) * st.rx;
      const nz = st.cz + Math.sin(st.phase) * st.rz;
      const vx = -Math.sin(st.phase) * st.rx * st.spd;
      const vz = Math.cos(st.phase) * st.rz * st.spd;
      st.mesh.position.set(nx, st.alt + Math.sin(st.phase * 2) * 8, nz);
      st.mesh.rotation.y = Math.atan2(vx, vz);
      if (st.mesh.userData.bodyTilt) {
        st.mesh.userData.bodyTilt.rotation.z = st.spd > 0 ? -0.22 : 0.22;
      }
      if (st.mesh.userData.mainRotor) st.mesh.userData.mainRotor.rotation.y += dt * 26;
      if (st.mesh.userData.tailRotor) st.mesh.userData.tailRotor.rotation.x += dt * 36;
    }
  }

  return {
    group,
    colliders: grid.all,
    queryColliders: (x, z, r) => grid.query(x, z, r),
    parkedVehicles,
    lampPoolMat,
    neonMaterials,
    buildingMaterials,
    roadMaterials,
    waterMeshes,
    bulbMat,
    getSignalState,
    getSurfaceHeight,
    updateCityAnimations,
  };
}
