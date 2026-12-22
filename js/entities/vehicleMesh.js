// V4 Sculpted Realistic 3D Vehicles — Smooth beveled silhouettes, rounded wheel arches, visible interior seats,
// brake calipers & multi-spoke alloy wheels, LED DRLs, side mirrors on stalks, glossy clearcoat paint.
// NOTE: Compatible with drop-in GLTFLoader .glb upgrades later without changing game physics.
import * as THREE from 'three';
import {
  createLicensePlateTexture,
  createBusRouteTexture,
  createRickshawArtTexture,
  createTruckArtTexture,
  createPoliceDoorTexture,
  createAmbulanceTexture,
  createShadowBlobTexture,
  createTireTreadTexture,
  createHoneycombGrilleTexture,
  createBusSideTexture,
  createArmyCamoTexture,
  createArmyStencilTexture,
  createBangladeshFlagTexture,
} from '../core/textures.js';
import { createSeatedDriverMesh } from './character.js';

const treadTex = createTireTreadTexture();
const tireMat = new THREE.MeshStandardMaterial({ map: treadTex, color: 0x171a20, roughness: 0.86, metalness: 0.06 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xe5e9f0, metalness: 0.9, roughness: 0.16 });
const caliperMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.4 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.6, metalness: 0.25 });
const interiorMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.92 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.96, roughness: 0.1 });
const roofTrimMatFallback = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x0a1626,
  roughness: 0.05,
  metalness: 0.15,
  reflectivity: 1.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
  transparent: true,
  opacity: 0.72,
});

const shadowTex = createShadowBlobTexture();
const plateTex = createLicensePlateTexture('ঢাকা মেট্রো-গ ১২-৩৪৫৬');
const cngPlateTex = createLicensePlateTexture('ঢাকা মেট্রো-থ ১১-২২৩৩');
const busRouteTex = createBusRouteTexture('উত্তরা → ফার্মগেট → মতিঝিল');
const rickshawArtTex = createRickshawArtTexture();
const truckArtTex = createTruckArtTexture();
const policeDoorTex = createPoliceDoorTexture();
const ambulanceTex = createAmbulanceTexture();
const honeycombTex = createHoneycombGrilleTexture();
const bluePlateTex = createLicensePlateTexture('ঢাকা-৭৫-৯৩২৫');
const armyCamoTex = createArmyCamoTexture();
const armyStencilTex = createArmyStencilTexture('বাংলাদেশ সেনাবাহিনী', 'BD ARMY • DHAKA');
const heliStencilTex = createArmyStencilTexture('আর্মি এভিয়েশন', 'BD ARMY AVIATION');
const bdFlagTex = createBangladeshFlagTexture();
const armyStencilMat = new THREE.MeshBasicMaterial({ map: armyStencilTex });
const heliStencilMat = new THREE.MeshBasicMaterial({ map: heliStencilTex });
const bdFlagMat = new THREE.MeshBasicMaterial({ map: bdFlagTex });
const bluePlateMat = new THREE.MeshBasicMaterial({ map: bluePlateTex });
const honeycombMat = new THREE.MeshStandardMaterial({ map: honeycombTex, roughness: 0.35, metalness: 0.55 });
const busSideTexCache = {};
function getBusSideMat(hex) {
  if (!busSideTexCache[hex]) {
    busSideTexCache[hex] = new THREE.MeshStandardMaterial({
      map: createBusSideTexture(hex),
      roughness: 0.28,
      metalness: 0.35,
    });
  }
  return busSideTexCache[hex];
}

const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
const cngPlateMat = new THREE.MeshBasicMaterial({ map: cngPlateTex });
const shadowMatBase = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.78 });

const trafficPaintCache = {};
function makeCarPaint(hex, isPlayer = false) {
  if (!isPlayer) {
    if (!trafficPaintCache[hex]) {
      trafficPaintCache[hex] = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.24,
        metalness: 0.45,
      });
    }
    return trafficPaintCache[hex];
  }
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.16,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    envMapIntensity: 1.35,
  });
}

const wheelGeoCache = {};
function getWheelGeos(radius, width, spoked) {
  const key = `${radius.toFixed(2)}_${width.toFixed(2)}_${spoked ? 1 : 0}`;
  if (wheelGeoCache[key]) return wheelGeoCache[key];
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, spoked ? 8 : 14);
  hubGeo.rotateZ(Math.PI / 2);
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, width + 0.03, 12);
  rotorGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(width + 0.04, radius * 1.06, 0.04);
  const calGeo = new THREE.BoxGeometry(0.14, 0.16, 0.12);
  wheelGeoCache[key] = { tireGeo, hubGeo, rotorGeo, spokeGeo, calGeo };
  return wheelGeoCache[key];
}

function createDetailedWheel(radius = 0.37, width = 0.27, spoked = false) {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  const g = getWheelGeos(radius, width, spoked);

  const tire = new THREE.Mesh(g.tireGeo, tireMat);
  tire.castShadow = true;
  spin.add(tire);

  const hub = new THREE.Mesh(g.hubGeo, rimMat);
  const rotor = new THREE.Mesh(g.rotorGeo, trimMat);
  spin.add(hub, rotor);

  const count = spoked ? 6 : 5;
  for (let i = 0; i < count; i++) {
    const spoke = new THREE.Mesh(g.spokeGeo, spoked ? chromeMat : rimMat);
    spoke.rotation.x = (i / count) * Math.PI;
    spin.add(spoke);
  }

  if (!spoked) {
    const cal = new THREE.Mesh(g.calGeo, caliperMat);
    cal.position.set(width * 0.25, radius * 0.22, -radius * 0.28);
    pivot.add(cal);
  }

  pivot.add(spin);
  pivot.userData.spin = spin;
  return pivot;
}

function addShadowBlob(group, width, length) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(width, length), shadowMatBase);
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.04;
  group.add(s);
}

function makeExtrudedSideProfile(points, width, bevel = 0.09, segs = 4) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segs,
  });
  geo.translate(0, 0, -(width - bevel * 2) / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function addWheelArches(group, wheelPositions, radius = 0.44, width = 0.34) {
  wheelPositions.forEach(([wx, wz]) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.055, 8, 16, Math.PI), trimMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(wx > 0 ? wx + 0.05 : wx - 0.05, radius - 0.05, wz);
    group.add(arch);
  });
  void width;
}

export function createVehicleMesh(type = 'car', colorHex = '#2563eb', options = {}) {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const paintMat = makeCarPaint(colorHex, !!options.isPlayer);
  const wheels = [];
  const frontWheels = [];
  const brakeLights = [];
  const leftIndicators = [];
  const rightIndicators = [];
  let headlightSpotGroup = null;

  if (type === 'cng') {
    // V10 Authentic Narrow-Nose Dhaka CNG Auto Rickshaw (clean 3-wheeler proportions — NOT a wide car box!)
    addShadowBlob(root, 1.75, 3.0);
    const bodyPaint = makeCarPaint(colorHex, !!options.isPlayer);
    const canvasTopMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.88 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

    // Slim tapered front cowl (0.78m wide over single front wheel!)
    const frontCowl = new THREE.Mesh(makeExtrudedSideProfile([
      [0.36, 0.36], [1.12, 0.38], [1.24, 0.68], [1.06, 1.06], [0.48, 1.08], [0.36, 0.68],
    ], 0.78, 0.05), bodyPaint);
    frontCowl.castShadow = true;
    bodyTilt.add(frontCowl);

    // Front wheel mudguard + slim front bumper bar
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.62), bodyPaint);
    fender.position.set(0, 0.62, 0.96);
    const frontBump = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.12), trimMat);
    frontBump.position.set(0, 0.4, 1.24);
    bodyTilt.add(fender, frontBump);

    // Flat floor deck + wider rear passenger cabin (1.34m wide, open side doors!)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 1.78), trimMat);
    floor.position.set(0, 0.38, -0.28);
    const rearTub = new THREE.Mesh(makeExtrudedSideProfile([
      [-1.24, 0.38], [-0.42, 0.38], [-0.42, 0.98], [-1.24, 1.04],
    ], 1.34, 0.05), bodyPaint);
    rearTub.castShadow = true;
    const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.84), yellowMat);
    rearStripe.position.set(0, 0.74, -0.82);
    bodyTilt.add(floor, rearTub, rearStripe);

    // Smooth curved dark-green canvas canopy roof
    const roof = new THREE.Mesh(makeExtrudedSideProfile([
      [-1.24, 1.46], [-1.14, 1.72], [-0.22, 1.8], [0.58, 1.66], [0.84, 1.46], [0.78, 1.41], [-1.24, 1.41],
    ], 1.34, 0.05), canvasTopMat);
    roof.castShadow = true;
    bodyTilt.add(roof);

    // Slim canopy support bars + narrow front windshield frame + handlebars
    [[-0.6, -1.16], [0.6, -1.16], [-0.46, 0.84], [0.46, 0.84]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), trimMat);
      p.position.set(px, 1.25, pz);
      bodyTilt.add(p);
    });
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 0.05), glassMat);
    shield.position.set(0, 1.26, 0.92);
    shield.rotation.x = -0.22;
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), trimMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.02, 0.64);
    bodyTilt.add(shield, handleBar);

    const drvSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.4), interiorMat);
    drvSeat.position.set(0, 0.68, 0.25);
    const paxSeat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.44), interiorMat);
    paxSeat.position.set(0, 0.78, -0.82);
    bodyTilt.add(drvSeat, paxSeat);

    const cngDriver = createSeatedDriverMesh('car');
    cngDriver.position.set(0, 0.68, 0.2);
    cngDriver.scale.setScalar(0.84);
    bodyTilt.add(cngDriver);
    root.userData.driverMesh = cngDriver;

    // Single centered round classic Dhaka CNG headlamp + yellow bezel
    const hlRing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), chromeMat);
    hlRing.rotation.x = Math.PI / 2;
    hlRing.position.set(0, 0.78, 1.23);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 14), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.78, 1.25);
    bodyTilt.add(hlRing, hl);

    const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.15), cngPlateMat);
    rPlate.rotation.y = Math.PI;
    rPlate.position.set(0, 0.54, -1.3);
    bodyTilt.add(rPlate);

    [-0.48, 0.48].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.07), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(tx, 0.74, -1.27);
      bodyTilt.add(tl);
      brakeLights.push(tl);
    });

    const fw = createDetailedWheel(0.28, 0.16, false);
    fw.position.set(0, 0.28, 0.96);
    root.add(fw); frontWheels.push(fw); wheels.push(fw);
    [-0.68, 0.68].forEach((wx) => {
      const rw = createDetailedWheel(0.28, 0.18, false);
      rw.position.set(wx, 0.28, -0.84);
      root.add(rw); wheels.push(rw);
    });
    root.userData.paintMat = bodyPaint;

  } else if (type === 'motorcycle' || type === 'street_bike') {
    // V15 Realistic Aerodynamic Sport Superbike — Sculpted Fairing, USD Forks, Clip-on Bars, Twin LEDs, Trellis Engine & Upswept Exhaust!
    addShadowBlob(root, 1.25, 2.75);
    const goldForkMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.25, metalness: 0.85 });
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.45, metalness: 0.72 });

    // Sculpted front nose fairing + aerodynamic side fairings + belly pan
    const fairing = new THREE.Mesh(makeExtrudedSideProfile([
      [-0.2, 0.36], [0.58, 0.38], [0.96, 0.78], [0.88, 1.06], [0.55, 1.12], [0.18, 0.96], [-0.24, 0.78],
    ], 0.48, 0.06), paintMat);
    fairing.castShadow = true;
    bodyTilt.add(fairing);

    // Sculpted teardrop fuel tank & sleek upswept tail cowl
    const tank = new THREE.Mesh(makeExtrudedSideProfile([
      [-0.22, 0.82], [0.36, 0.82], [0.48, 1.04], [0.22, 1.14], [-0.14, 1.02],
    ], 0.44, 0.07), paintMat);
    tank.castShadow = true;
    const tailCowl = new THREE.Mesh(makeExtrudedSideProfile([
      [-1.08, 0.96], [-0.46, 0.82], [-0.36, 0.94], [-0.94, 1.1],
    ], 0.32, 0.05), paintMat);
    tailCowl.castShadow = true;
    bodyTilt.add(tank, tailCowl);

    // Tinted aerodynamic bubble windscreen
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.06), glassMat);
    screen.position.set(0, 1.18, 0.68);
    screen.rotation.x = -0.82;
    bodyTilt.add(screen);

    // Exposed engine block, rear swingarm & golden USD front telescopic forks!
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.48), engineMat);
    engine.position.set(0, 0.56, 0.05);
    const swingarm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.72), engineMat);
    swingarm.position.set(0, 0.4, -0.45);
    bodyTilt.add(engine, swingarm);
    [-0.12, 0.12].forEach((fx) => {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.76, 10), goldForkMat);
      fork.rotation.x = -0.38;
      fork.position.set(fx, 0.72, 0.68);
      bodyTilt.add(fork);
    });

    // Upswept angled carbon/titanium sport exhaust canister
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.92, 12), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.24;
    exhaust.position.set(0.24, 0.54, -0.52);
    bodyTilt.add(exhaust);

    // Stepped rider + pillion racing saddle
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.46, 6, 10), interiorMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.25, 1.0, 0.48);
    seat.position.set(0, 0.88, -0.32);
    bodyTilt.add(seat);

    // Clip-on handlebars with grips & fairing mirrors
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.82, 8), trimMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 1.06, 0.52);
    bodyTilt.add(handle);
    [-0.3, 0.3].forEach((mx) => {
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), trimMat);
      mir.position.set(mx, 1.24, 0.66);
      bodyTilt.add(mir);
    });

    // Twin slanted LED projector headlights + sharp LED tail bar
    [-0.12, 0.12].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      hl.position.set(lx, 0.9, 0.94);
      hl.rotation.z = lx > 0 ? 0.22 : -0.22;
      bodyTilt.add(hl);
    });
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tl.position.set(0, 1.02, -1.06);
    bodyTilt.add(tl);
    brakeLights.push(tl);

    // Realistic 3D human rider seated naturally on sportbike
    const rider = createSeatedDriverMesh('bike');
    rider.position.set(0, 0.88, -0.22);
    bodyTilt.add(rider);
    root.userData.driverMesh = rider;

    const fw = createDetailedWheel(0.36, 0.16, true);
    fw.position.set(0, 0.36, 0.82);
    root.add(fw); frontWheels.push(fw); wheels.push(fw);
    const rw = createDetailedWheel(0.36, 0.22, true);
    rw.position.set(0, 0.36, -0.78);
    root.add(rw); wheels.push(rw);
    root.userData.paintMat = paintMat;

  } else if (type === 'pickup' || type === 'police') {
    const isPol = type === 'police' || options.isPolice;
    const pMat = isPol ? makeCarPaint('#f8fafc', !!options.isPlayer) : paintMat;
    addShadowBlob(root, 2.8, 5.6);

    const lower = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.45, 0.46], [2.42, 0.46], [2.56, 0.88], [2.36, 1.12], [1.05, 1.16], [-2.45, 1.16],
    ], 2.06, 0.1), pMat);
    lower.castShadow = true;
    bodyTilt.add(lower);

    const cab = new THREE.Mesh(makeExtrudedSideProfile([
      [-0.22, 1.14], [1.05, 1.14], [0.64, 1.84], [-0.22, 1.86],
    ], 1.88, 0.08), pMat);
    cab.castShadow = true;
    bodyTilt.add(cab);

    const bedInner = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.2, 2.18), trimMat);
    bedInner.position.set(0, 1.12, -1.28);
    bodyTilt.add(bedInner);
    [-0.9, 0.9].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 8), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, 1.52, -1.28);
      bodyTilt.add(rail);
    });

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.08), glassMat);
    wind.position.set(0, 1.48, 0.88);
    wind.rotation.x = -0.5;
    bodyTilt.add(wind);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.08), chromeMat);
    grille.position.set(0, 0.84, 2.54);
    bodyTilt.add(grille);

    [-0.76, 0.76].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      hl.position.set(lx, 0.86, 2.56);
      bodyTilt.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 0.9, -2.5);
      bodyTilt.add(tl);
      brakeLights.push(tl);
    });

    if (isPol) {
      const doorMat = new THREE.MeshBasicMaterial({ map: policeDoorTex });
      [-1.06, 1.06].forEach((side) => {
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.46), doorMat);
        decal.position.set(side, 0.84, 0.3);
        decal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        bodyTilt.add(decal);
      });
      const bar = new THREE.Group();
      const red = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.24), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      red.position.x = -0.34;
      const blue = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.24), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
      blue.position.x = 0.34;
      bar.add(red, blue);
      bar.position.set(0, 1.96, 0.25);
      bodyTilt.add(bar);
      root.userData.sirenRed = red;
      root.userData.sirenBlue = blue;
    }

    const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.2), plateMat);
    fp.position.set(0, 0.52, 2.6);
    bodyTilt.add(fp);

    const wPos = [[-1.02, 1.52, true], [1.02, 1.52, true], [-1.02, -1.52, false], [1.02, -1.52, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.5, 0.34);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.44, 0.3, false);
      w.position.set(wx, 0.44, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = pMat;

  } else if (type === 'truck') {
    addShadowBlob(root, 3.0, 8.2);
    const cab = new THREE.Mesh(makeExtrudedSideProfile([
      [1.2, 0.52], [3.5, 0.52], [3.65, 1.4], [3.3, 2.62], [1.2, 2.62],
    ], 2.34, 0.1), paintMat);
    cab.castShadow = true;
    bodyTilt.add(cab);

    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.12, 4.9), new THREE.MeshStandardMaterial({ map: truckArtTex, roughness: 0.48 }));
    cargo.position.set(0, 1.75, -1.35);
    cargo.castShadow = true;
    bodyTilt.add(cargo);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.72, 0.08), glassMat);
    wind.position.set(0, 2.05, 3.48);
    bodyTilt.add(wind);

    // Steel front bull-bar & roof carrier on Cargo Truck
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.34, 0.2), chromeMat);
    bullBar.position.set(0, 0.65, 3.68);
    const roofCarrier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 1.8), trimMat);
    roofCarrier.position.set(0, 2.74, 2.2);
    bodyTilt.add(bullBar, roofCarrier);

    [-0.85, 0.85].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      hl.position.set(lx, 0.95, 3.62);
      bodyTilt.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 0.95, -3.84);
      bodyTilt.add(tl);
      brakeLights.push(tl);
    });

    [[-1.12, 2.3, true], [1.12, 2.3, true], [-1.12, -2.2, false], [1.12, -2.2, false]].forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.5, 0.34, false);
      w.position.set(wx, 0.5, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = paintMat;

  } else if (type === 'ambulance') {
    addShadowBlob(root, 2.6, 5.6);
    const whiteMat = makeCarPaint('#f8fafc', !!options.isPlayer);
    const van = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.5, 0.42], [2.5, 0.42], [2.62, 1.1], [2.16, 2.16], [-2.5, 2.16],
    ], 2.06, 0.1), whiteMat);
    van.castShadow = true;
    bodyTilt.add(van);

    const ambDoor = new THREE.MeshBasicMaterial({ map: ambulanceTex });
    [-1.06, 1.06].forEach((side) => {
      const dec = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.85), ambDoor);
      dec.position.set(side, 1.32, -0.4);
      dec.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyTilt.add(dec);
    });
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.28), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    beacon.position.set(0, 2.28, 0.9);
    bodyTilt.add(beacon);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 0.08), glassMat);
    wind.position.set(0, 1.58, 2.4);
    wind.rotation.x = -0.35;
    bodyTilt.add(wind);

    [-0.78, 0.78].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      hl.position.set(lx, 0.84, 2.62);
      bodyTilt.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 0.9, -2.54);
      bodyTilt.add(tl);
      brakeLights.push(tl);
    });

    [[-1.02, 1.55, true], [1.02, 1.55, true], [-1.02, -1.55, false], [1.02, -1.55, false]].forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.42, 0.28, false);
      w.position.set(wx, 0.42, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = whiteMat;

  } else if (type === 'suv') {
    // Modern Red Dhaka Showroom SUV (inspired by user reference Image 2: dotted honeycomb grille, roof rails, sharp LEDs)
    addShadowBlob(root, 2.7, 5.4);
    const lower = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.25, 0.44], [2.25, 0.44], [2.38, 0.85], [2.18, 1.12], [1.05, 1.18], [-2.18, 1.2], [-2.32, 0.9],
    ], 2.02, 0.13, 5), paintMat);
    lower.castShadow = true;
    bodyTilt.add(lower);

    const cabin = new THREE.Mesh(makeExtrudedSideProfile([
      [-1.98, 1.14], [0.95, 1.14], [0.32, 1.76], [-1.72, 1.76],
    ], 1.78, 0.1, 4), paintMat);
    cabin.castShadow = true;
    bodyTilt.add(cabin);

    // Chrome roof rails
    [-0.76, 0.76].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, 1.84, -0.72);
      bodyTilt.add(rail);
    });

    const fGlass = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.62, 0.08), glassMat);
    fGlass.position.set(0, 1.45, 0.68);
    fGlass.rotation.x = -0.78;
    const rGlass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.56, 0.08), glassMat);
    rGlass.position.set(0, 1.45, -1.86);
    rGlass.rotation.x = 0.45;
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.46, 2.0), glassMat);
    sGlass.position.set(0, 1.45, -0.62);
    // Real structural B-pillar & C-pillar dividing SUV windows cleanly!
    const suvPillarB = new THREE.Mesh(new THREE.BoxGeometry(1.87, 0.48, 0.14), trimMat);
    suvPillarB.position.set(0, 1.45, -0.25);
    const suvPillarC = new THREE.Mesh(new THREE.BoxGeometry(1.87, 0.48, 0.18), paintMat);
    suvPillarC.position.set(0, 1.45, -1.18);
    // Chrome lower window trim + windshield wipers
    const suvTrim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.035, 2.05), chromeMat);
    suvTrim.position.set(0, 1.22, -0.62);
    const suvWiper = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.025, 0.03), trimMat);
    suvWiper.position.set(-0.28, 1.18, 0.96);
    suvWiper.rotation.z = 0.22;
    bodyTilt.add(fGlass, rGlass, sGlass, suvPillarB, suvPillarC, suvTrim, suvWiper);

    // Wide dotted honeycomb grille + chrome bumper trim + badge
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.34, 0.1), honeycombMat);
    grille.position.set(0, 0.88, 2.38);
    const lowerGrille = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 0.1), trimMat);
    lowerGrille.position.set(0, 0.56, 2.38);
    const badge = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 16), chromeMat);
    badge.position.set(0, 0.88, 2.44);
    bodyTilt.add(grille, lowerGrille, badge);

    [-0.78, 0.78].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      hl.position.set(lx, 0.92, 2.36);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 1.02, -2.32);
      bodyTilt.add(hl, tl);
      brakeLights.push(tl);
    });

    const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.2), plateMat);
    fp.position.set(0, 0.62, 2.45);
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.2), plateMat);
    rp.rotation.y = Math.PI;
    rp.position.set(0, 0.78, -2.38);
    bodyTilt.add(fp, rp);

    const wPos = [[-0.98, 1.42, true], [0.98, 1.42, true], [-0.98, -1.42, false], [0.98, -1.42, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.48, 0.32);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.41, 0.28, false);
      w.position.set(wx, 0.41, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = paintMat;

  } else if (type === 'jeep') {
    // Iconic Bangladesh Olive-Green Canvas-Top Utility Jeep (inspired by user reference Image 3!)
    addShadowBlob(root, 2.65, 5.2);
    const bodyPaint = makeCarPaint(colorHex, !!options.isPlayer);
    const canvasMat = new THREE.MeshStandardMaterial({ color: 0x2a2d28, roughness: 0.9 });

    const body = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.18, 0.56], [2.15, 0.56], [2.2, 1.18], [0.92, 1.24], [-2.18, 1.24],
    ], 1.96, 0.06), bodyPaint);
    body.castShadow = true;
    bodyTilt.add(body);

    // Tall flat-sided front windshield cabin + rounded rolled canvas top
    const cabGlassFrame = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.68, 0.14), bodyPaint);
    cabGlassFrame.position.set(0, 1.56, 0.85);
    cabGlassFrame.rotation.x = -0.14;
    bodyTilt.add(cabGlassFrame);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.16), glassMat);
    wind.position.set(0, 1.56, 0.86);
    wind.rotation.x = -0.14;
    bodyTilt.add(wind);

    const canvasTop = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.16, 1.24], [0.85, 1.24], [0.76, 1.94], [0.42, 2.08], [-1.85, 2.06], [-2.16, 1.88],
    ], 1.92, 0.07), canvasMat);
    canvasTop.castShadow = true;
    bodyTilt.add(canvasTop);

    // Heavy front steel bumper + horizontal slatted grille + blue Bangla plate + yellow fog lamps
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.24, 0.26), trimMat);
    fBump.position.set(0, 0.56, 2.28);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.1), honeycombMat);
    grille.position.set(0, 0.94, 2.2);
    const badge = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16), chromeMat);
    badge.position.set(0, 0.94, 2.26);
    bodyTilt.add(fBump, grille, badge);

    [-0.56, 0.56].forEach((lx) => {
      // Twin round headlights
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      hl.rotation.x = Math.PI / 2;
      hl.position.set(lx, 0.94, 2.22);
      // Yellow square fog lamps on bumper
      const fogL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.1), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      fogL.position.set(lx * 0.72, 0.72, 2.28);
      // Corner amber blinkers
      const amb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      amb.position.set(lx * 1.56, 0.94, 2.2);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx * 1.35, 0.92, -2.2);
      bodyTilt.add(hl, fogL, amb, tl);
      brakeLights.push(tl);
    });

    // Tall vertical side mirrors
    [-1.06, 1.06].forEach((mx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.18), trimMat);
      m.position.set(mx, 1.48, 0.85);
      bodyTilt.add(m);
    });

    // Iconic Blue Utility Bangla License Plate!
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.2), bluePlateMat);
    fp.position.set(0, 0.56, 2.43);
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.2), bluePlateMat);
    rp.rotation.y = Math.PI;
    rp.position.set(0, 0.62, -2.25);
    bodyTilt.add(fp, rp);

    const wPos = [[-0.98, 1.42, true], [0.98, 1.42, true], [-0.98, -1.42, false], [0.98, -1.42, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.52, 0.34);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.46, 0.32, false);
      w.position.set(wx, 0.46, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = bodyPaint;

  } else if (type === 'rickshaw') {
    addShadowBlob(root, 1.9, 2.8);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
    const hoodMat = new THREE.MeshStandardMaterial({ map: rickshawArtTex, roughness: 0.6 });
    const seatBox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.52, 1.1), frameMat);
    seatBox.position.set(0, 0.62, -0.45);
    seatBox.castShadow = true;
    bodyTilt.add(seatBox);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.88, 1.05), hoodMat);
    hood.position.set(0, 1.32, -0.56);
    hood.castShadow = true;
    bodyTilt.add(hood);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), chromeMat);
    bar.rotation.x = Math.PI / 2 - 0.15;
    bar.position.set(0, 0.62, 0.36);
    bodyTilt.add(bar);
    const fw = createDetailedWheel(0.36, 0.1, true);
    fw.position.set(0, 0.36, 0.96);
    root.add(fw); wheels.push(fw);
    [-0.68, 0.68].forEach((wx) => {
      const rw = createDetailedWheel(0.36, 0.1, true);
      rw.position.set(wx, 0.36, -0.55);
      root.add(rw); wheels.push(rw);
    });
    root.userData.paintMat = frameMat;

  } else if (type === 'bus') {
    // V7 Realistic Dhaka Express City Bus — Individual framed windows, folding passenger door, wipers, extended mirrors, AC pods!
    addShadowBlob(root, 3.25, 10.4);
    const busBody = new THREE.Mesh(makeExtrudedSideProfile([
      [-4.65, 0.52], [4.58, 0.52], [4.74, 1.3], [4.64, 2.98], [4.32, 3.28], [-4.58, 3.28], [-4.72, 2.96],
    ], 2.58, 0.12), paintMat);
    busBody.castShadow = true;
    bodyTilt.add(busBody);

    // High-detail realistic bus side panels (6 individually framed windows, rubber gaskets, visible seats, passenger door!)
    const sidePanelMat = getBusSideMat(colorHex);
    [-1.31, 1.31].forEach((sx) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 2.66), sidePanelMat);
      panel.position.set(sx, 1.88, 0);
      panel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyTilt.add(panel);
    });

    // Panoramic front windshield with center mullion + real windshield wipers!
    const frontWind = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 0.1), glassMat);
    frontWind.position.set(0, 2.22, 4.68);
    const frontMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 0.13), trimMat);
    frontMullion.position.set(0, 2.22, 4.69);
    bodyTilt.add(frontWind, frontMullion);
    [-0.52, 0.52].forEach((wx) => {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.04), trimMat);
      wiper.position.set(wx, 1.72, 4.75);
      wiper.rotation.z = 0.28;
      bodyTilt.add(wiper);
    });

    // Rear passenger window & engine vent grille + rear bumper
    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 0.1), glassMat);
    rearWin.position.set(0, 2.38, -4.68);
    const rearVent = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 0.1), honeycombMat);
    rearVent.position.set(0, 1.05, -4.7);
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.34, 0.24), trimMat);
    fBump.position.set(0, 0.65, 4.74);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.34, 0.24), trimMat);
    rBump.position.set(0, 0.65, -4.72);
    const fGrille = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 0.1), honeycombMat);
    fGrille.position.set(0, 1.15, 4.72);
    bodyTilt.add(rearWin, rearVent, fBump, rBump, fGrille);

    // Glowing Bangla Destination Board above front windshield
    const routeBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.44), new THREE.MeshBasicMaterial({ map: busRouteTex }));
    routeBoard.position.set(0, 2.98, 4.72);
    bodyTilt.add(routeBoard);

    // Extended bus side mirrors on curved arms!
    [-1.34, 1.34].forEach((mx) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), chromeMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(mx, 2.15, 4.78);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.18), trimMat);
      mir.position.set(mx + (mx > 0 ? 0.1 : -0.1), 2.02, 5.02);
      bodyTilt.add(arm, mir);
    });

    // Twin roof AC pods
    [-1.4, 1.4].forEach((az) => {
      const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 2.2), roofTrimMatFallback);
      acPod.position.set(0, 3.44, az);
      bodyTilt.add(acPod);
    });

    // Projector headlights, fog lights & rear LED clusters
    [-0.95, 0.95].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      hl.position.set(lx, 1.02, 4.74);
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      fog.position.set(lx * 0.92, 0.68, 4.84);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 1.15, -4.72);
      bodyTilt.add(hl, fog, tl);
      brakeLights.push(tl);
    });

    const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.22), plateMat);
    fp.position.set(0, 0.66, 4.88);
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.22), plateMat);
    rp.rotation.y = Math.PI;
    rp.position.set(0, 0.66, -4.86);
    bodyTilt.add(fp, rp);

    const wPos = [[-1.24, 2.85, true], [1.24, 2.85, true], [-1.24, -2.85, false], [1.24, -2.85, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.56, 0.36);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.5, 0.34, false);
      w.position.set(wx, 0.5, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = paintMat;

  } else if (type === 'leguna') {
    addShadowBlob(root, 2.4, 5.2);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.48, 1.75), paintMat);
    cab.position.set(0, 1.2, 1.3);
    cab.castShadow = true;
    bodyTilt.add(cab);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.42, 2.8), paintMat);
    floor.position.set(0, 0.66, -0.95);
    bodyTilt.add(floor);
    [-0.72, 0.72].forEach((bx) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 2.4), interiorMat);
      bench.position.set(bx, 1.04, -0.95);
      bodyTilt.add(bench);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 4.4), chromeMat);
    roof.position.set(0, 2.1, -0.1);
    bodyTilt.add(roof);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.56, 0.08), glassMat);
    wind.position.set(0, 1.46, 2.18);
    bodyTilt.add(wind);
    [[-0.94, 1.48, true], [0.94, 1.48, true], [-0.94, -1.48, false], [0.94, -1.48, false]].forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.38, 0.24, false);
      w.position.set(wx, 0.38, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = paintMat;

  } else if (type === 'supercar' || type === 'hypercar' || type === 'valkyrie' || type === 'aventis' || type === 'gt_coupe' || type === 'tempest' || type === 'stratos') {
    // V15 Bespoke Exotic Supercar & Hypercar Fleet:
    // - valkyrie / tempest / stratos / aventis / gt_coupe / hypercar / supercar
    const isValkyrie = type === 'valkyrie' || type === 'tempest';
    const isAventis = type === 'aventis' || type === 'stratos';
    const isGt = type === 'gt_coupe';
    const isHyper = type === 'hypercar' || isValkyrie || isAventis;
    addShadowBlob(root, 2.8, 5.35);

    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x12161f, roughness: 0.34, metalness: 0.54 });
    const caliperMat = new THREE.MeshStandardMaterial({
      color: isValkyrie ? 0x06b6d4 : isAventis ? 0x84cc16 : isGt ? 0xef4444 : 0xfacc15,
      roughness: 0.32,
      metalness: 0.45,
    });
    const engineAccentMat = new THREE.MeshStandardMaterial({
      color: isValkyrie ? 0x06b6d4 : 0xdc2626,
      roughness: 0.3,
      metalness: 0.52,
    });
    const nitroFlameMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const nitroFlames = [];

    const bodyW = isValkyrie ? 2.22 : isAventis || type === 'hypercar' ? 2.18 : isGt ? 2.08 : 2.12;

    // Sculpted profile per exotic class
    const lowerPts = isValkyrie
      ? [[-2.36, 0.24], [2.34, 0.24], [2.44, 0.42], [2.02, 0.64], [0.95, 0.78], [-1.15, 0.82], [-2.3, 0.78], [-2.4, 0.38]]
      : isGt
        ? [[-2.26, 0.31], [2.24, 0.31], [2.35, 0.56], [2.1, 0.82], [0.92, 0.92], [-1.18, 0.95], [-2.22, 0.9], [-2.32, 0.46]]
        : [[-2.28, 0.27], [2.28, 0.27], [2.38, 0.45], [2.06, 0.68], [1.02, 0.84], [-1.08, 0.88], [-2.24, 0.84], [-2.35, 0.42]];

    const lower = new THREE.Mesh(makeExtrudedSideProfile(lowerPts, bodyW, 0.08, 4), paintMat);
    lower.castShadow = true;
    bodyTilt.add(lower);

    // Sculpted Greenhouse Canopy (Teardrop Fighter Bubble on Valkyrie, Fastback Coupe on GT, Wedge Glass on V12s)
    const cabW = isValkyrie ? 1.38 : isGt ? 1.66 : 1.6;
    const cabPts = isValkyrie
      ? [[-1.08, 0.78], [0.98, 0.78], [0.22, 1.12], [-0.66, 1.11]]
      : isGt
        ? [[-1.42, 0.91], [0.86, 0.91], [0.24, 1.28], [-0.72, 1.27]]
        : [[-1.14, 0.84], [0.96, 0.84], [0.18, 1.18], [-0.74, 1.18]];
    const cabinGlass = new THREE.Mesh(makeExtrudedSideProfile(cabPts, cabW, 0.05, 3), glassMat);
    bodyTilt.add(cabinGlass);

    if (!isValkyrie) {
      const roofTopY = isGt ? 1.25 : 1.14;
      const roofCap = new THREE.Mesh(makeExtrudedSideProfile([
        [-0.82, roofTopY], [0.24, roofTopY], [0.06, roofTopY + 0.07], [-0.7, roofTopY + 0.07],
      ], cabW - 0.14, 0.04, 3), paintMat);
      bodyTilt.add(roofCap);
    }

    // Front Aero Splitter, Side Venturi Tunnels & Rear Carbon Diffuser Fins
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.1, 0.065, 0.48), carbonMat);
    splitter.position.set(0, 0.25, 2.24);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.14, 0.24, 0.32), carbonMat);
    diffuser.position.set(0, 0.35, -2.28);
    bodyTilt.add(splitter, diffuser);

    [-0.55, -0.2, 0.2, 0.55].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.24), carbonMat);
      fin.position.set(fx, 0.33, -2.35);
      bodyTilt.add(fin);
    });

    [-1, 1].forEach((s) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 2.55), carbonMat);
      skirt.position.set(s * (bodyW / 2 - 0.01), 0.28, 0);
      const intake = new THREE.Mesh(
        new THREE.BoxGeometry(isValkyrie ? 0.14 : 0.07, isValkyrie ? 0.3 : 0.25, isValkyrie ? 0.95 : 0.62),
        carbonMat
      );
      intake.position.set(s * (bodyW / 2 + 0.005), 0.6, -0.55);
      bodyTilt.add(skirt, intake);
    });

    // Twin Hood Power Bulges on GT Coupe OR Glass Mid-Engine V12 Bay on Exotics
    if (isGt) {
      [-0.32, 0.32].forEach((hx) => {
        const bulge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.95), carbonMat);
        bulge.position.set(hx, 0.89, 1.38);
        bulge.rotation.x = 0.08;
        bodyTilt.add(bulge);
      });
    } else {
      const engineDeck = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 1.04), glassMat);
      engineDeck.position.set(0, 0.92, -1.48);
      engineDeck.rotation.x = 0.08;
      [-0.22, 0.22].forEach((vx) => {
        const bank = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.74), engineAccentMat);
        bank.position.set(vx, 0.88, -1.48);
        bodyTilt.add(bank);
      });
      bodyTilt.add(engineDeck);
    }

    // Active Rear Aero Wing + Dorsal Fin on Valkyrie / Hypercar
    const wingY = isValkyrie ? 1.2 : isGt ? 1.22 : isHyper ? 1.24 : 1.12;
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + (isValkyrie ? 0.08 : 0.02), 0.055, isValkyrie ? 0.4 : 0.34),
      isHyper || isGt ? carbonMat : paintMat
    );
    wing.position.set(0, wingY, -2.18);
    wing.rotation.x = 0.12;
    [-0.6, 0.6].forEach((px) => {
      const py = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.22), carbonMat);
      py.position.set(px, wingY - 0.22, -2.12);
      bodyTilt.add(py);
    });
    bodyTilt.add(wing);

    if (isValkyrie || type === 'hypercar') {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.54), carbonMat);
      scoop.position.set(0, isValkyrie ? 1.15 : 1.25, -0.32);
      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 1.38), carbonMat);
      dorsal.position.set(0, 1.04, -1.38);
      bodyTilt.add(scoop, dorsal);
    }

    // Signature Laser / Y-DRL Headlights & Full-Width LED Tail Blade
    const hlColor = isValkyrie ? 0xe0f2fe : 0xfef9c3;
    const hlMat = new THREE.MeshBasicMaterial({ color: hlColor });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1e2d });
    [-0.78, 0.78].forEach((lx) => {
      const hlMain = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.09), hlMat);
      hlMain.position.set(lx, isValkyrie ? 0.56 : 0.62, 2.26);
      hlMain.rotation.z = lx > 0 ? -0.24 : 0.24;
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.065, 0.12), carbonMat);
      mir.position.set(lx > 0 ? bodyW / 2 + 0.08 : -bodyW / 2 - 0.08, 0.88, 0.45);
      bodyTilt.add(hlMain, mir);
    });
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.22, 0.095, 0.08), tlMat);
    tailBar.position.set(0, 0.74, -2.35);
    bodyTilt.add(tailBar);
    brakeLights.push(tailBar);

    // Exhaust Pipes + Attached Translucent Blue-Cyan Nitro Flame Cones (ZERO floating particle balls!)
    const exhaustXs = isAventis ? [-0.14, 0, 0.14] : isValkyrie ? [-0.32, 0.32] : [-0.26, -0.1, 0.1, 0.26];
    const exhaustY = isValkyrie ? 0.56 : isAventis ? 0.52 : 0.42;
    exhaustXs.forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.2, 12), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, exhaustY, -2.36);
      bodyTilt.add(pipe);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.48, 10), nitroFlameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ex, exhaustY, -2.64);
      flame.visible = false;
      bodyTilt.add(flame);
      nitroFlames.push(flame);
    });
    root.userData.nitroFlames = nitroFlames;

    const wPos = [[-1.03, 1.4, true], [1.03, 1.4, true], [-1.05, -1.38, false], [1.05, -1.38, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.43, 0.34);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.37, 0.29, false);
      const yCal = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.12), caliperMat);
      yCal.position.set(wx > 0 ? 0.08 : -0.08, 0.08, -0.1);
      w.add(yCal);
      w.position.set(wx, 0.37, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = paintMat;

  } else if (type === 'army_jeep') {
    // V10 Clean Matte Bangladesh Army Olive Tactical Patrol 4x4 (ZERO stretched nose textures!)
    addShadowBlob(root, 2.65, 5.1);
    const armyMat = new THREE.MeshStandardMaterial({ color: colorHex || '#36462b', roughness: 0.72, metalness: 0.16 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x24301c, roughness: 0.88 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1a201c, roughness: 0.52, metalness: 0.65 });

    const body = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.18, 0.52], [2.2, 0.52], [2.26, 1.04], [2.14, 1.22], [0.95, 1.26], [-2.18, 1.26],
    ], 1.96, 0.07), armyMat);
    body.castShadow = true;
    bodyTilt.add(body);

    const roof = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.14, 1.24], [0.76, 1.24], [0.64, 2.0], [-2.1, 2.0],
    ], 1.86, 0.06), canopyMat);
    roof.castShadow = true;
    bodyTilt.add(roof);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.08), glassMat);
    wind.position.set(0, 1.62, 0.78);
    wind.rotation.x = -0.16;
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 2.15), steelMat);
    rack.position.set(0, 2.08, -0.74);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 1.7, 6), steelMat);
    antenna.position.set(-0.84, 2.18, -1.94);
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.4, 0.2), steelMat);
    bullBar.position.set(0, 0.82, 2.34);
    const spare = createDetailedWheel(0.41, 0.26, false);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.02, -2.3);
    bodyTilt.add(wind, rack, antenna, bullBar, spare);

    [-1.0, 1.0].forEach((sx) => {
      const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.4), armyStencilMat);
      dec.position.set(sx, 0.94, 0.05);
      dec.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyTilt.add(dec);
    });

    [-0.7, 0.7].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 14), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      hl.rotation.x = Math.PI / 2;
      hl.position.set(lx, 1.0, 2.29);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 0.96, -2.21);
      bodyTilt.add(hl, tl);
      brakeLights.push(tl);
    });

    const wPos = [[-1.0, 1.46, true], [1.0, 1.46, true], [-1.0, -1.44, false], [1.0, -1.44, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.54, 0.34);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.47, 0.32, false);
      w.position.set(wx, 0.47, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = armyMat;

  } else if (type === 'army_truck') {
    // V10 Clean Heavy 6x6 Bangladesh Army Tactical Troop Carrier (crisp olive finish, zero stretched UVs!)
    addShadowBlob(root, 3.2, 8.6);
    const armyMat = new THREE.MeshStandardMaterial({ color: colorHex || '#334227', roughness: 0.74, metalness: 0.16 });
    const canvasMat = new THREE.MeshStandardMaterial({ color: 0x3f4f31, roughness: 0.92 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1a201b, roughness: 0.55, metalness: 0.65 });

    const cab = new THREE.Mesh(makeExtrudedSideProfile([
      [1.1, 0.65], [3.65, 0.65], [3.74, 1.44], [3.54, 1.72], [2.58, 1.76], [2.35, 2.66], [1.1, 2.68],
    ], 2.36, 0.08), armyMat);
    cab.castShadow = true;
    bodyTilt.add(cab);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.9, 4.72), armyMat);
    bed.position.set(0, 1.38, -1.48);
    bed.castShadow = true;
    const canopy = new THREE.Mesh(makeExtrudedSideProfile([
      [-3.8, 1.82], [0.88, 1.82], [0.82, 2.86], [0.55, 3.14], [-3.58, 3.14], [-3.8, 2.86],
    ], 2.4, 0.07), canvasMat);
    canopy.castShadow = true;
    bodyTilt.add(bed, canopy);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.7, 0.08), glassMat);
    wind.position.set(0, 2.22, 2.48);
    wind.rotation.x = -0.18;
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.4, 0.3), steelMat);
    fBump.position.set(0, 0.84, 3.8);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.5, 0.09), trimMat);
    grille.position.set(0, 1.34, 3.74);
    bodyTilt.add(wind, fBump, grille);

    [-1.23, 1.23].forEach((sx) => {
      const dec = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), armyStencilMat);
      dec.position.set(sx, 2.42, -1.45);
      dec.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyTilt.add(dec);
    });

    [-0.9, 0.9].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.09), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      hl.position.set(lx, 1.24, 3.76);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.09), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 1.08, -3.86);
      bodyTilt.add(hl, tl);
      brakeLights.push(tl);
    });

    const wPos = [
      [-1.18, 2.65, true], [1.18, 2.65, true],
      [-1.18, -1.15, false], [1.18, -1.15, false],
      [-1.18, -2.55, false], [1.18, -2.55, false],
    ];
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.54, 0.34, false);
      w.position.set(wx, 0.54, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = armyMat;

  } else if (type === 'helicopter') {
    // V13 Aerodynamic Sculpted Tactical Helicopter (Curved Nose & Belly, Wrap-Around Canopy, Tapered Cylindrical Tailboom, Shrouded Fenestron Tail Rotor, FLIR Turret!)
    addShadowBlob(root, 4.6, 9.8);
    const heliMat = new THREE.MeshStandardMaterial({ color: colorHex || '#36462b', roughness: 0.36, metalness: 0.34 });
    const darkOliveMat = new THREE.MeshStandardMaterial({ color: 0x25321e, roughness: 0.52, metalness: 0.28 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.38, metalness: 0.78 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.58 });
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    // Smooth curved aerodynamic helicopter cabin fuselage (LatheGeometry rotated along Z, squashed to sleek oval cross-section!)
    const heliProfile = [
      new THREE.Vector2(0.001, -2.45),
      new THREE.Vector2(0.55, -2.25),
      new THREE.Vector2(0.92, -1.65),
      new THREE.Vector2(1.08, -0.7),
      new THREE.Vector2(1.12, 0.55),
      new THREE.Vector2(1.06, 1.55),
      new THREE.Vector2(0.86, 2.35),
      new THREE.Vector2(0.52, 2.95),
      new THREE.Vector2(0.18, 3.22),
      new THREE.Vector2(0.001, 3.3),
    ];
    const heliGeo = new THREE.LatheGeometry(heliProfile, 24);
    heliGeo.rotateX(Math.PI / 2);
    heliGeo.scale(1.02, 0.86, 1.0);
    const fuse = new THREE.Mesh(heliGeo, heliMat);
    fuse.position.set(0, 1.58, 0.15);
    fuse.castShadow = true;
    bodyTilt.add(fuse);

    // Side aerodynamic gear sponsons / troop step pods
    [-1.08, 1.08].forEach((sx) => {
      const sponson = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.55, 8, 12), darkOliveMat);
      sponson.rotation.x = Math.PI / 2;
      sponson.scale.set(0.82, 1.0, 0.72);
      sponson.position.set(sx, 1.06, -0.05);
      bodyTilt.add(sponson);
    });

    // Wrap-around sculpted tinted cockpit canopy glass + cabin side windows
    const frontGlass = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      glassMat
    );
    frontGlass.scale.set(0.98, 0.72, 1.25);
    frontGlass.rotation.x = Math.PI * 0.36;
    frontGlass.position.set(0, 1.72, 1.92);
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.62, 1.85), glassMat);
    sideGlass.position.set(0, 1.78, 0.35);
    bodyTilt.add(frontGlass, sideGlass);

    // Chin FLIR Electro-Optical Sensor Turret + Nose Searchlight
    const flirMount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 12), metalMat);
    flirMount.position.set(0, 0.88, 2.58);
    const flirBall = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), metalMat);
    flirBall.position.set(0, 0.74, 2.62);
    const flirLens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    flirLens.position.set(0, 0.74, 2.8);
    bodyTilt.add(flirMount, flirBall, flirLens);

    // Streamlined Twin-Turbine Doghouse Fairing + Dual Angled Exhaust Nozzles
    const cowling = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.85, 8, 16), darkOliveMat);
    cowling.rotation.x = Math.PI / 2;
    cowling.scale.set(1.08, 1.0, 0.72);
    cowling.position.set(0, 2.52, -0.35);
    bodyTilt.add(cowling);
    [-0.44, 0.44].forEach((ex) => {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.55, 12), metalMat);
      nozzle.rotation.x = Math.PI / 2 - 0.18;
      nozzle.rotation.z = ex > 0 ? -0.22 : 0.22;
      nozzle.position.set(ex, 2.52, -1.55);
      bodyTilt.add(nozzle);
    });

    // Tapered Cylindrical Tailboom (sleek, NEVER a square stick!) + Swept Stabilizers + Shrouded Fenestron Tail Fin!
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.46, 4.9, 16), heliMat);
    boom.rotation.x = Math.PI / 2 + 0.04;
    boom.position.set(0, 1.88, -3.95);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.54), darkOliveMat);
    hStab.position.set(0, 1.94, -5.05);
    [-1.2, 1.2].forEach((ex) => {
      const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.48), heliMat);
      endPlate.position.set(ex, 1.98, -5.08);
      bodyTilt.add(endPlate);
    });

    const vFin = new THREE.Mesh(makeExtrudedSideProfile([
      [-6.55, 1.55], [-5.55, 1.55], [-6.12, 3.38], [-6.78, 3.32],
    ], 0.2, 0.05), heliMat);

    // Shrouded Fenestron Ring Housing around Tail Rotor!
    const fenestronRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.11, 10, 24), darkOliveMat);
    fenestronRing.rotation.y = Math.PI / 2;
    fenestronRing.position.set(0, 2.38, -6.18);

    const flagL = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.46), bdFlagMat);
    flagL.position.set(-0.15, 2.98, -6.28);
    flagL.rotation.y = -Math.PI / 2;
    const flagR = flagL.clone();
    flagR.position.x = 0.15;
    flagR.rotation.y = Math.PI / 2;
    bodyTilt.add(boom, hStab, vFin, fenestronRing, flagL, flagR);

    [-1.16, 1.16].forEach((sx) => {
      const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.4), heliStencilMat);
      dec.position.set(sx, 1.38, -0.32);
      dec.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyTilt.add(dec);
    });

    // Curved Tubular Skid Landing Gear + Boarding Step Bars
    [-1.24, 1.24].forEach((sx) => {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.6, 10), metalMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.12, 0.35);
      const frontTip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.58, 10), metalMat);
      frontTip.rotation.x = Math.PI / 2 - 0.62;
      frontTip.position.set(sx, 0.27, 2.8);
      const stepBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 1.8), metalMat);
      stepBar.position.set(sx * 0.98, 0.45, 0.25);
      bodyTilt.add(skid, frontTip, stepBar);
      [-0.85, 1.25].forEach((sz) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.96, 10), metalMat);
        strut.position.set(sx * 0.84, 0.52, sz);
        strut.rotation.z = sx > 0 ? 0.32 : -0.32;
        bodyTilt.add(strut);
      });
    });

    // Navigation & Anti-Collision Strobe Lights
    const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    portLight.position.set(-1.26, 2.18, -5.08);
    const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    stbdLight.position.set(1.26, 2.18, -5.08);
    const tailLight = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    tailLight.position.set(0, 3.42, -6.48);
    bodyTilt.add(portLight, stbdLight, tailLight);

    // Rotor Mast + Detailed 5-Blade Swept Main Rotor + Smooth Motion-Blur Disc
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.62, 12), metalMat);
    mast.position.set(0, 3.02, 0.08);
    bodyTilt.add(mast);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 3.36, 0.08);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.18, 14), metalMat);
    const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), darkOliveMat);
    hubCap.position.y = 0.08;
    mainRotor.add(hub, hubCap);
    for (let i = 0; i < 5; i++) {
      const arm = new THREE.Group();
      arm.rotation.y = (i / 5) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 4.55), bladeMat);
      blade.position.z = 2.35;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.36), tipMat);
      tip.position.z = 4.52;
      arm.add(blade, tip);
      mainRotor.add(arm);
    }
    const rotorDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4.65, 32),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
    );
    rotorDisc.rotation.x = -Math.PI / 2;
    mainRotor.add(rotorDisc);
    bodyTilt.add(mainRotor);

    // Shrouded 4-Blade Fenestron Tail Rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.08, 2.38, -6.18);
    for (let i = 0; i < 4; i++) {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.92, 0.1), bladeMat);
      tb.rotation.x = (i / 4) * Math.PI;
      tailRotor.add(tb);
    }
    bodyTilt.add(tailRotor);

    const pilot = createSeatedDriverMesh('car');
    pilot.position.set(0.36, 1.24, 1.28);
    pilot.scale.setScalar(0.9);
    bodyTilt.add(pilot);
    root.userData.driverMesh = pilot;

    root.userData.isHelicopter = true;
    root.userData.mainRotor = mainRotor;
    root.userData.tailRotor = tailRotor;
    root.userData.rotorDisc = rotorDisc;
    root.userData.hideInCockpit = [fuse, frontGlass, sideGlass];
    root.userData.paintMat = heliMat;

  } else if (type === 'fighter_jet') {
    // V17 Supersonic Delta-Wing Fighter Jet (Bengal Thunder F-16X — Bubble Canopy, Swept Delta Wings, Wingtip Missiles & Afterburner!)
    addShadowBlob(root, 7.6, 11.4);
    const jetMat = makeCarPaint(colorHex || '#475569', !!options.isPlayer);
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.58 });
    const canopyMat = new THREE.MeshPhysicalMaterial({ color: 0x162436, roughness: 0.05, metalness: 0.25, clearcoat: 1.0, transparent: true, opacity: 0.86 });
    const missileMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.3 });

    // Needle-nosed supersonic fuselage via LatheGeometry
    const fPts = [
      new THREE.Vector2(0.46, -5.6),
      new THREE.Vector2(0.58, -4.4),
      new THREE.Vector2(0.76, -1.8),
      new THREE.Vector2(0.84, 0.8),
      new THREE.Vector2(0.68, 3.2),
      new THREE.Vector2(0.32, 4.9),
      new THREE.Vector2(0.01, 6.2),
    ];
    const fuseGeo = new THREE.LatheGeometry(fPts, 24);
    fuseGeo.rotateX(Math.PI / 2);
    fuseGeo.scale(1.15, 0.82, 1.0);
    const fuse = new THREE.Mesh(fuseGeo, jetMat);
    fuse.position.y = 1.48;
    fuse.castShadow = true;
    bodyTilt.add(fuse);

    // Sleek fighter bubble canopy
    const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.85, 10, 18), canopyMat);
    canopy.rotation.x = Math.PI / 2 - 0.06;
    canopy.scale.set(0.95, 1.0, 0.72);
    canopy.position.set(0, 2.04, 1.75);
    const radome = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.55, 16), darkMat);
    radome.rotation.x = Math.PI / 2;
    radome.position.set(0, 1.48, 5.45);
    bodyTilt.add(canopy, radome);

    // Swept supersonic delta wings + wingtip air-to-air missiles + twin canted vertical stabilizers!
    const makeDeltaWing = (side) => {
      const s = new THREE.Shape();
      s.moveTo(0, 1.9);
      s.lineTo(side * 4.9, -2.1);
      s.lineTo(side * 4.9, -3.1);
      s.lineTo(0, -3.4);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
      g.rotateX(-Math.PI / 2);
      return g;
    };
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(makeDeltaWing(side), jetMat);
      wing.position.set(0, 1.38, 0);
      wing.castShadow = true;
      const missile = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.4, 10), missileMat);
      missile.rotation.x = Math.PI / 2;
      missile.position.set(side * 4.95, 1.42, -2.3);
      const mTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.35, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      mTip.rotation.x = Math.PI / 2;
      mTip.position.set(side * 4.95, 1.42, -0.95);
      const vFin = new THREE.Mesh(makeExtrudedSideProfile([
        [-5.3, 1.65], [-3.1, 1.65], [-4.5, 3.65], [-5.45, 3.6],
      ], 0.12, 0.03), darkMat);
      vFin.position.x = side * 0.52;
      vFin.rotation.z = side * -0.22;
      bodyTilt.add(wing, missile, mTip, vFin);
    });

    // Huge supersonic afterburner nozzle + glowing blue/orange flame cone
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.85, 18), darkMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 1.48, -5.65);
    const abCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 3.2, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    abCore.rotation.x = -Math.PI / 2;
    abCore.position.set(0, 1.48, -7.45);
    abCore.visible = false;
    root.userData.nitroFlames = [abCore];
    bodyTilt.add(nozzle, abCore);

    // Retractable landing gear
    const landingGear = new THREE.Group();
    const nw = createDetailedWheel(0.24, 0.16, false);
    nw.position.set(0, 0.24, 3.4);
    const lw = createDetailedWheel(0.3, 0.2, false);
    lw.position.set(-1.45, 0.3, -1.1);
    const rw = createDetailedWheel(0.3, 0.2, false);
    rw.position.set(1.45, 0.3, -1.1);
    landingGear.add(nw, lw, rw);
    bodyTilt.add(landingGear);

    root.userData.isAirplane = true;
    root.userData.landingGear = landingGear;
    root.userData.hideInCockpit = [fuse, radome, canopy];
    root.userData.paintMat = jetMat;

  } else if (type === 'airplane') {
    // V13 Sleek Sculpted Executive Business Jet (Dhaka SkyJet — Continuous Ogive Lathe Fuselage, Swept Tapered Airfoil Wings, Swept T-Tail, Contoured Twin Turbofans!)
    addShadowBlob(root, 11.4, 11.6);
    const jetMat = makeCarPaint(colorHex || '#f8fafc', !!options.isPlayer);
    const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x008751, roughness: 0.24, metalness: 0.36 });
    const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.36 });
    const engMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.76 });
    const darkRadomeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // Continuous aerodynamic ogive fuselage via LatheGeometry (ZERO blocky cone-to-cylinder seam!)
    const fusePts = [
      new THREE.Vector2(0.001, -5.95),
      new THREE.Vector2(0.14, -5.65),
      new THREE.Vector2(0.46, -4.55),
      new THREE.Vector2(0.78, -3.15),
      new THREE.Vector2(0.92, -1.65),
      new THREE.Vector2(0.94, 1.85),
      new THREE.Vector2(0.88, 3.25),
      new THREE.Vector2(0.72, 4.25),
      new THREE.Vector2(0.45, 5.05),
      new THREE.Vector2(0.18, 5.58),
      new THREE.Vector2(0.001, 5.75),
    ];
    const fuseGeo = new THREE.LatheGeometry(fusePts, 28);
    fuseGeo.rotateX(Math.PI / 2);
    fuseGeo.scale(1.0, 1.04, 1.0);
    const fuse = new THREE.Mesh(fuseGeo, jetMat);
    fuse.position.set(0, 1.62, 0);
    fuse.castShadow = true;

    // Subtle dark weather-radar nose cone tip
    const radome = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.32, 16), darkRadomeMat);
    radome.rotation.x = Math.PI / 2;
    radome.position.set(0, 1.62, 5.62);

    // Flush curved executive cockpit windshield visor
    const cockWin = new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 22, 14, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.16, Math.PI * 0.34),
      glassMat
    );
    cockWin.scale.set(0.98, 0.84, 1.38);
    cockWin.position.set(0, 1.72, 3.45);
    bodyTilt.add(fuse, radome, cockWin);

    // Sleek Emerald & Crimson Bangladeshi aviation livery cheatlines + flush oval executive cabin windows
    [-0.935, 0.935].forEach((sx) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.19, 6.2), emeraldMat);
      stripe.position.set(sx, 1.46, 0.1);
      const rStripe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 6.2), redAccentMat);
      rStripe.position.set(sx, 1.33, 0.1);
      bodyTilt.add(stripe, rStripe);
      for (let wz = -1.85; wz <= 2.45; wz += 0.68) {
        const win = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.14, 4, 8), glassMat);
        win.rotation.x = Math.PI / 2;
        win.scale.set(0.35, 1.0, 1.0);
        win.position.set(sx, 1.82, wz);
        bodyTilt.add(win);
      }
    });

    // Real Swept Tapered Trapezoidal Airfoil Main Wings (ExtrudeGeometry — NOT flat rectangles!)
    const makeSweptWingGeo = (side) => {
      const s = new THREE.Shape();
      // In XY plane (will rotateX(-PI/2) so X -> world X, Y -> world -Z)
      s.moveTo(0, -1.55);
      s.lineTo(side * 5.65, 0.95);
      s.lineTo(side * 5.65, 1.78);
      s.lineTo(0, 0.88);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.15,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.05,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);
      return geo;
    };

    // Contoured Turbofan Nacelle Geometry (LatheGeometry)
    const nacPts = [
      new THREE.Vector2(0.24, -1.05),
      new THREE.Vector2(0.35, -0.55),
      new THREE.Vector2(0.41, 0.25),
      new THREE.Vector2(0.39, 0.88),
      new THREE.Vector2(0.31, 1.05),
    ];
    const nacGeo = new THREE.LatheGeometry(nacPts, 18);
    nacGeo.rotateX(Math.PI / 2);

    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(makeSweptWingGeo(side), jetMat);
      wing.position.set(side * 0.62, 1.24, 0.15);
      wing.rotation.z = side * 0.055; // Subtle real aerodynamic dihedral!
      wing.castShadow = true;

      // Sculpted Blended Swept Winglet + Nav Light
      const winglet = new THREE.Mesh(makeExtrudedSideProfile([
        [-1.72, 0], [-0.92, 0], [-1.52, 0.96], [-1.96, 0.94],
      ], 0.08, 0.025), emeraldMat);
      winglet.position.set(side * 6.22, 1.54, 0.0);
      winglet.rotation.z = side * -0.22;

      const nav = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ color: side < 0 ? 0xef4444 : 0x22c55e })
      );
      nav.position.set(side * 6.45, 2.48, -1.72);

      // Rear-Fuselage Executive Jet Twin Turbofans (Gulfstream style — sleek & balanced!)
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 1.05), jetMat);
      pylon.position.set(side * 1.08, 1.78, -2.95);
      const pod = new THREE.Mesh(nacGeo, engMat);
      pod.position.set(side * 1.48, 1.82, -2.95);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.045, 8, 18), chromeMat);
      lip.position.set(side * 1.48, 1.82, -1.94);
      const afterburner = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14), glowMat);
      afterburner.rotation.y = Math.PI;
      afterburner.position.set(side * 1.48, 1.82, -3.98);

      const abCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.23, 1.25, 12),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      abCone.rotation.x = -Math.PI / 2;
      abCone.position.set(side * 1.48, 1.82, -4.62);
      abCone.visible = false;
      if (!root.userData.nitroFlames) root.userData.nitroFlames = [];
      root.userData.nitroFlames.push(abCone);

      bodyTilt.add(wing, winglet, nav, pylon, pod, lip, afterburner, abCone);
    });

    // Swept Vertical Tail Fin + Executive Swept T-Tail Horizontal Stabilizers!
    const vTail = new THREE.Mesh(makeExtrudedSideProfile([
      [-5.65, 1.72], [-3.55, 1.72], [-4.95, 4.18], [-5.98, 4.15],
    ], 0.18, 0.045), emeraldMat);

    const makeTailWingGeo = (side) => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.58);
      s.lineTo(side * 2.25, 0.35);
      s.lineTo(side * 2.25, 0.85);
      s.lineTo(0, 0.42);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2 });
      geo.rotateX(-Math.PI / 2);
      return geo;
    };
    const hTailL = new THREE.Mesh(makeTailWingGeo(-1), jetMat);
    const hTailR = new THREE.Mesh(makeTailWingGeo(1), jetMat);
    hTailL.position.set(0, 4.02, -5.32);
    hTailR.position.set(0, 4.02, -5.32);

    const flagL = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.58), bdFlagMat);
    flagL.position.set(-0.14, 3.05, -5.05);
    flagL.rotation.y = -Math.PI / 2;
    const flagR = flagL.clone();
    flagR.position.x = 0.14;
    flagR.rotation.y = Math.PI / 2;
    bodyTilt.add(vTail, hTailL, hTailR, flagL, flagR);

    // Retractable 3-Wheel Landing Gear (auto-retracts cleanly above 7m!)
    const landingGear = new THREE.Group();
    const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.92, 8), chromeMat);
    noseStrut.position.set(0, 0.68, 3.55);
    const noseWheel = createDetailedWheel(0.24, 0.16, false);
    noseWheel.position.set(0, 0.24, 3.55);
    landingGear.add(noseStrut, noseWheel);
    [-1.55, 1.55].forEach((gx) => {
      const mStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.96, 8), chromeMat);
      mStrut.position.set(gx, 0.7, -0.35);
      const mWheel = createDetailedWheel(0.31, 0.21, false);
      mWheel.position.set(gx, 0.31, -0.35);
      landingGear.add(mStrut, mWheel);
    });
    bodyTilt.add(landingGear);

    root.userData.isAirplane = true;
    root.userData.landingGear = landingGear;
    root.userData.hideInCockpit = [fuse, radome, cockWin];
    root.userData.paintMat = jetMat;

  } else if (type === 'sovereign') {
    // V15 Ultra-Luxury Grand Limousine (Bengal Sovereign V12 — Vertical Chrome Waterfall Grille, Two-Tone Coachwork, Hood Ornament!)
    addShadowBlob(root, 2.85, 6.2);
    const silverTwoTone = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.55, clearcoat: 1.0 });

    const lower = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.62, 0.36], [2.62, 0.36], [2.72, 0.98], [2.56, 1.12], [1.15, 1.16], [-2.52, 1.14], [-2.68, 0.88],
    ], 2.12, 0.1, 4), paintMat);
    lower.castShadow = true;
    bodyTilt.add(lower);

    // Signature two-tone satin-silver hood & stately greenhouse roof!
    const hoodCap = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 1.56), silverTwoTone);
    hoodCap.position.set(0, 1.16, 1.82);
    const cabin = new THREE.Mesh(makeExtrudedSideProfile([
      [-1.72, 1.12], [0.98, 1.12], [0.56, 1.62], [-1.36, 1.62],
    ], 1.82, 0.08, 4), silverTwoTone);
    cabin.castShadow = true;
    bodyTilt.add(hoodCap, cabin);

    // Tinted luxury privacy glass & thick executive C-pillar
    const fGlass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.52, 0.08), glassMat);
    fGlass.position.set(0, 1.38, 0.78);
    fGlass.rotation.x = -0.62;
    const rGlass = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.48, 0.08), glassMat);
    rGlass.position.set(0, 1.38, -1.52);
    rGlass.rotation.x = 0.56;
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.38, 1.92), glassMat);
    sGlass.position.set(0, 1.38, -0.34);
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(1.89, 0.4, 0.18), trimMat);
    bPillar.position.set(0, 1.38, -0.18);
    bodyTilt.add(fGlass, rGlass, sGlass, bPillar);

    // Iconic Tall Vertical Chrome Waterfall Pantheon Grille + Sculpted Hood Ornament!
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.68, 0.12), chromeMat);
    grilleFrame.position.set(0, 0.78, 2.71);
    bodyTilt.add(grilleFrame);
    for (let gx = -0.38; gx <= 0.38; gx += 0.11) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.58, 0.15), trimMat);
      slat.position.set(gx, 0.78, 2.72);
      bodyTilt.add(slat);
    }
    const ornament = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), chromeMat);
    ornament.position.set(0, 1.24, 2.58);
    ornament.rotation.x = 0.2;
    bodyTilt.add(ornament);

    // Crisp rectangular LED headlamps, jewel tail lamps & chrome waist beltline
    [-0.78, 0.78].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      hl.position.set(lx, 0.88, 2.68);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx * 1.12, 0.86, -2.65);
      bodyTilt.add(hl, tl);
      brakeLights.push(tl);
    });
    const beltline = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.04, 4.95), chromeMat);
    beltline.position.set(0, 1.06, -0.02);
    bodyTilt.add(beltline);

    const wPos = [[-1.02, 1.72, true], [1.02, 1.72, true], [-1.02, -1.68, false], [1.02, -1.68, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.48, 0.32);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.42, 0.28, false);
      w.position.set(wx, 0.42, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = paintMat;

  } else {
    // V4 SCULPTED SEDAN (Corolla / Allion Dhaka Private Car feel!)
    addShadowBlob(root, 2.6, 5.25);

    const lowerMesh = new THREE.Mesh(makeExtrudedSideProfile([
      [-2.24, 0.4], [2.18, 0.4], [2.36, 0.72], [2.2, 0.96], [1.08, 1.05], [-2.08, 1.06], [-2.28, 0.84],
    ], 1.98, 0.12, 5), paintMat);
    lowerMesh.castShadow = true;
    lowerMesh.receiveShadow = true;
    bodyTilt.add(lowerMesh);

    const cabinMesh = new THREE.Mesh(makeExtrudedSideProfile([
      [-1.36, 1.0], [1.02, 1.0], [0.38, 1.56], [-0.88, 1.56],
    ], 1.68, 0.09, 4), paintMat);
    cabinMesh.castShadow = true;
    bodyTilt.add(cabinMesh);

    // Interior seats, headrests, dashboard & steering wheel visible through tinted glass!
    const fSeats = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.46, 0.32), interiorMat);
    fSeats.position.set(0, 1.16, 0.05);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.35), trimMat);
    dash.position.set(0, 1.08, 0.65);
    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 6, 14), trimMat);
    steerWheel.position.set(0.36, 1.18, 0.45); // Right-hand drive (Bangladesh!)
    steerWheel.rotation.x = 0.4;
    const rSeats = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.32), interiorMat);
    rSeats.position.set(0, 1.16, -0.68);
    // Roof shark-fin antenna + rear diffuser
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), paintMat);
    fin.position.set(0, 1.66, -0.72);
    fin.rotation.x = -0.4;
    bodyTilt.add(fSeats, dash, steerWheel, rSeats, fin);

    // Flush reflective windshields & side glass
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 0.08), glassMat);
    frontGlass.position.set(0, 1.29, 0.78);
    frontGlass.rotation.x = -0.82;
    bodyTilt.add(frontGlass);
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.6, 0.08), glassMat);
    rearGlass.position.set(0, 1.29, -1.16);
    rearGlass.rotation.x = 0.74;
    bodyTilt.add(rearGlass);
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.42, 1.44), glassMat);
    sideWin.position.set(0, 1.28, -0.2);
    // Realistic B-pillar separating front & rear door windows + chrome beltline trim + front wipers!
    const carPillarB = new THREE.Mesh(new THREE.BoxGeometry(1.77, 0.44, 0.13), trimMat);
    carPillarB.position.set(0, 1.28, -0.18);
    const carTrim = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.03, 1.48), chromeMat);
    carTrim.position.set(0, 1.07, -0.2);
    const carWiperL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.03), trimMat);
    carWiperL.position.set(-0.3, 1.06, 1.02);
    carWiperL.rotation.z = 0.22;
    const carWiperR = carWiperL.clone();
    carWiperR.position.x = 0.25;
    bodyTilt.add(sideWin, carPillarB, carTrim, carWiperL, carWiperR);

    // Subtle trunk spoiler lip & chrome exhaust tip
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.2), paintMat);
    spoiler.position.set(0, 1.08, -2.12);
    bodyTilt.add(spoiler);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.62, 0.36, -2.32);
    bodyTilt.add(exhaust);

    // Contoured front/rear bumpers & chrome radiator grille
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.22), trimMat);
    fBump.position.set(0, 0.44, 2.28);
    bodyTilt.add(fBump);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.22), trimMat);
    rBump.position.set(0, 0.44, -2.26);
    bodyTilt.add(rBump);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.26, 0.1), honeycombMat);
    grille.position.set(0, 0.62, 2.34);
    const badge = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 14), chromeMat);
    badge.position.set(0, 0.78, 2.38);
    bodyTilt.add(grille, badge);

    // Side mirrors on stalks & chrome door handles
    [-1.04, 1.04].forEach((mx) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 4, 8), paintMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(mx, 1.08, 0.62);
      bodyTilt.add(m);
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.2), chromeMat);
      h1.position.set(mx * 0.99, 0.88, 0.12);
      const h2 = h1.clone();
      h2.position.set(mx * 0.99, 0.88, -0.68);
      bodyTilt.add(h1, h2);
    });

    // LED DRL Headlights, bright Taillights & Blinking Amber Turn Indicators
    [-0.68, 0.68].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      hl.position.set(lx, 0.76, 2.36);
      bodyTilt.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.1), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 0.84, -2.31);
      bodyTilt.add(tl);
      brakeLights.push(tl);

      const indF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0x78350f }));
      indF.position.set(lx * 1.32, 0.76, 2.33);
      const indR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.1), new THREE.MeshBasicMaterial({ color: 0x78350f }));
      indR.position.set(lx * 1.34, 0.84, -2.31);
      bodyTilt.add(indF, indR);
      if (lx > 0) leftIndicators.push(indF, indR);
      else rightIndicators.push(indF, indR);
    });

    const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.19), plateMat);
    fp.position.set(0, 0.48, 2.41);
    bodyTilt.add(fp);
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.19), plateMat);
    rp.rotation.y = Math.PI;
    rp.position.set(0, 0.5, -2.39);
    bodyTilt.add(rp);

    const wPos = [[-0.95, 1.38, true], [0.95, 1.38, true], [-0.95, -1.38, false], [0.95, -1.38, false]];
    addWheelArches(bodyTilt, wPos.map(([x, z]) => [x, z]), 0.44, 0.3);
    wPos.forEach(([wx, wz, isFront]) => {
      const w = createDetailedWheel(0.37, 0.26, false);
      w.position.set(wx, 0.37, wz);
      root.add(w); wheels.push(w);
      if (isFront) frontWheels.push(w);
    });
    root.userData.paintMat = paintMat;
  }

  if (options.isPlayer) {
    headlightSpotGroup = new THREE.Group();
    const spot = new THREE.SpotLight(0xfff1c4, 0, 110, Math.PI / 4.5, 0.62, 1.05);
    spot.position.set(0, 1.15, type === 'bus' ? 4.5 : type === 'truck' ? 3.5 : 2.15);
    const target = new THREE.Object3D();
    target.position.set(0, 0.0, 36);
    headlightSpotGroup.add(spot, target);
    spot.target = target;
    headlightSpotGroup.userData.spot = spot;
    root.add(headlightSpotGroup);

    // V11 Authentic 3D Flight-Sim Glass Cockpit (Airplane / Helicopter) & Automotive Driver Cabin!
    const isBus = type === 'bus';
    const isTruck = type === 'truck' || type === 'army_truck';
    const isBike = type === 'motorcycle';
    const isHeli = type === 'helicopter';
    const isPlane = type === 'airplane';
    const isAir = isHeli || isPlane;
    const isSuper = type === 'supercar' || type === 'hypercar' || type === 'valkyrie' || type === 'aventis' || type === 'gt_coupe';
    const isCng = type === 'cng' || type === 'rickshaw';
    const cockpitOffset = isPlane
      ? { x: 0, y: 2.52, z: 3.92 }
      : isHeli
        ? { x: 0.25, y: 2.1, z: 1.98 }
        : isBus
          ? { x: 0.46, y: 2.38, z: 3.72 }
          : isTruck
            ? { x: 0.45, y: 2.28, z: 2.05 }
            : isSuper
              ? { x: 0.36, y: 1.06, z: 0.22 }
              : isBike
                ? { x: 0, y: 1.48, z: -0.05 }
                : isCng
                  ? { x: 0, y: 1.36, z: 0.16 }
                  : type === 'ambulance'
                    ? { x: 0.4, y: 1.65, z: 1.55 }
                    : type === 'suv' || type === 'jeep' || type === 'army_jeep' || type === 'pickup' || type === 'police'
                      ? { x: 0.36, y: 1.52, z: 0.25 }
                      : { x: 0.35, y: 1.34, z: 0.22 };

    const cockpitGroup = new THREE.Group();
    cockpitGroup.visible = false;

    const ox = cockpitOffset.x;
    const oy = cockpitOffset.y;
    const oz = cockpitOffset.z;

    if (isAir) {
      // === V12 WIDE-PANORAMIC DOWNWARD-VISIBLE 3D GLASS FLIGHT DECK ===
      // Low-profile compact instrument console sits along the bottom 22% of the screen so 78% of the windshield
      // is wide open — letting pilots clearly see the runway, buildings, highways & lakes directly BELOW the nose!
      const panelDarkMat = new THREE.MeshStandardMaterial({ color: 0x0d141f, roughness: 0.72, metalness: 0.28 });
      const coamingMat = new THREE.MeshStandardMaterial({ color: 0x151e2c, roughness: 0.85, metalness: 0.15 });
      const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 });
      const yokeGripMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.48, metalness: 0.35 });

      // Low-slung sloped instrument deck & glareshield lip (lowered 20cm so city & ground below are wide open!)
      const mainPanel = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.32, 0.34), panelDarkMat);
      mainPanel.position.set(ox, oy - 0.48, oz + 0.78);
      const floorApron = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 1.24), panelDarkMat);
      floorApron.position.set(ox, oy - 0.62, oz + 0.38);
      const glareHood = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.04, 0.42), coamingMat);
      glareHood.position.set(ox, oy - 0.315, oz + 0.82);
      glareHood.rotation.x = 0.14;
      cockpitGroup.add(mainPanel, floorApron, glareHood);

      // Slim Autopilot MCP strip right under lowered glareshield
      const mcpBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.042, 0.05), bezelMat);
      mcpBar.position.set(ox, oy - 0.34, oz + 0.66);
      cockpitGroup.add(mcpBar);
      [-0.32, -0.16, 0, 0.16, 0.32].forEach((kx) => {
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10), chromeMat);
        knob.rotation.x = Math.PI / 2;
        knob.position.set(ox + kx, oy - 0.34, oz + 0.63);
        cockpitGroup.add(knob);
      });

      // Wide-Set Slim Panoramic Canopy Frame Pillars + High Overhead Brow (zero tunnel vision!)
      [-1, 1].forEach((side) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.18, 0.07), coamingMat);
        pillar.position.set(ox + side * 1.04, oy + 0.24, oz + 0.72);
        pillar.rotation.z = side * 0.16;
        pillar.rotation.x = 0.22;
        cockpitGroup.add(pillar);
      });
      const overheadBrow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.36), coamingMat);
      overheadBrow.position.set(ox, oy + 0.78, oz + 0.58);
      overheadBrow.rotation.x = 0.22;
      cockpitGroup.add(overheadBrow);

      // Compact Crisp Dual Glass Cockpit MFD (512x256 Live PFD + Nav Radar) along lower deck
      const mfdCanvas = document.createElement('canvas');
      mfdCanvas.width = 512;
      mfdCanvas.height = 256;
      const mfdTex = new THREE.CanvasTexture(mfdCanvas);
      mfdTex.colorSpace = THREE.SRGBColorSpace;

      const mfdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.195, 0.028), bezelMat);
      mfdBezel.position.set(ox, oy - 0.445, oz + 0.655);
      mfdBezel.rotation.x = 0.12;
      const mfdScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.73, 0.175),
        new THREE.MeshBasicMaterial({ map: mfdTex })
      );
      mfdScreen.position.set(ox, oy - 0.443, oz + 0.638);
      mfdScreen.rotation.y = Math.PI;
      mfdScreen.rotation.x = -0.12;
      cockpitGroup.add(mfdBezel, mfdScreen);

      // Frameless Ultra-Clear Translucent Green HUD Combiner Glass (zero black side posts blocking view!)
      const hudCanvas = document.createElement('canvas');
      hudCanvas.width = 384;
      hudCanvas.height = 256;
      const hudTex = new THREE.CanvasTexture(hudCanvas);
      hudTex.colorSpace = THREE.SRGBColorSpace;

      [-0.11, 0.11].forEach((hx) => {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.022), bezelMat);
        hinge.position.set(ox + hx, oy - 0.295, oz + 0.7);
        cockpitGroup.add(hinge);
      });
      const hudTint = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.185),
        new THREE.MeshBasicMaterial({ color: 0x052e1c, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })
      );
      hudTint.position.set(ox, oy - 0.205, oz + 0.7);
      hudTint.rotation.x = 0.15;
      const hudProj = new THREE.Mesh(
        new THREE.PlaneGeometry(0.31, 0.18),
        new THREE.MeshBasicMaterial({
          map: hudTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      hudProj.position.set(ox, oy - 0.205, oz + 0.696);
      hudProj.rotation.y = Math.PI;
      hudProj.rotation.x = -0.15;
      cockpitGroup.add(hudTint, hudProj);

      // Low-Profile Ergonomic Flight Yoke (never obscures PFD or ground view!)
      const steerPivot = new THREE.Group();
      steerPivot.position.set(ox, oy - 0.51, oz + 0.47);
      steerPivot.rotation.x = -0.1;

      const hubBox = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.04, 14), bezelMat);
      hubBox.rotation.x = Math.PI / 2;
      const hubBadge = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshBasicMaterial({ color: 0x19d48b }));
      hubBadge.rotation.y = Math.PI;
      hubBadge.position.z = -0.021;
      const crossArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 10), yokeGripMat);
      crossArm.rotation.z = Math.PI / 2;
      [-1, 1].forEach((s) => {
        const horn = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.095, 6, 10), yokeGripMat);
        horn.position.set(s * 0.155, 0.042, -0.01);
        horn.rotation.z = s * -0.1;
        const apBtn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.007, 0.007, 0.01, 8),
          new THREE.MeshBasicMaterial({ color: s < 0 ? 0xef4444 : 0x38bdf8 })
        );
        apBtn.position.set(s * 0.15, 0.098, -0.014);
        steerPivot.add(horn, apBtn);
      });
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.28, 10), bezelMat);
      column.rotation.x = Math.PI / 2 + 0.25;
      column.position.set(0, -0.04, 0.14);
      steerPivot.add(hubBox, hubBadge, crossArm, column);
      cockpitGroup.add(steerPivot);

      // Right-Hand Pilot Throttle Pedestal
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.32), panelDarkMat);
      pedestal.position.set(ox - 0.44, oy - 0.54, oz + 0.49);
      cockpitGroup.add(pedestal);
      const throttleGroup = new THREE.Group();
      throttleGroup.position.set(ox - 0.44, oy - 0.46, oz + 0.51);
      [-0.028, 0.028].forEach((tx) => {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.085, 8), chromeMat);
        stalk.position.set(tx, 0.038, 0);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.046, 10), yokeGripMat);
        handle.rotation.z = Math.PI / 2;
        handle.position.set(tx, 0.082, 0);
        throttleGroup.add(stalk, handle);
      });
      cockpitGroup.add(throttleGroup);

      root.userData.steerWheel = steerPivot;
      root.userData.throttleGroup = throttleGroup;
      root.userData.avionics = {
        mfdCanvas,
        mfdCtx: mfdCanvas.getContext('2d'),
        mfdTex,
        hudCanvas,
        hudCtx: hudCanvas.getContext('2d'),
        hudTex,
        lastDraw: 0,
        baseYokeZ: oz + 0.47,
      };
    } else {
      // === AUTOMOTIVE / BUS / BIKE DRIVER CABIN DASHBOARD (Live Digital Cluster + Framed Windshield!) ===
      const dashW = isBus ? 2.18 : isBike ? 0.68 : isCng ? 0.94 : 1.62;
      const dashZ = oz + (isBus ? 0.82 : isBike ? 0.66 : 0.76);
      const dashY = oy - (isBus ? 0.38 : isBike ? 0.3 : 0.28);

      const dashBoard = new THREE.Mesh(
        new THREE.BoxGeometry(dashW, isBike ? 0.12 : 0.26, 0.46),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.68, metalness: 0.22 })
      );
      dashBoard.position.set(isBike || isCng ? 0 : ox * 0.15, dashY, dashZ);
      cockpitGroup.add(dashBoard);

      // Instrument binnacle hood + Live Digital Speed/Gear/RPM Canvas Cluster
      const carClusterCanvas = document.createElement('canvas');
      carClusterCanvas.width = 256;
      carClusterCanvas.height = 96;
      const carClusterTex = new THREE.CanvasTexture(carClusterCanvas);
      carClusterTex.colorSpace = THREE.SRGBColorSpace;

      const cluster = new THREE.Mesh(
        new THREE.PlaneGeometry(isBike ? 0.26 : 0.44, isBike ? 0.1 : 0.14),
        new THREE.MeshBasicMaterial({ map: carClusterTex })
      );
      cluster.position.set(ox, dashY + 0.145, dashZ - 0.232);
      cluster.rotation.y = Math.PI;
      cockpitGroup.add(cluster);

      const steerPivot = new THREE.Group();
      steerPivot.position.set(ox, dashY + (isBus ? 0.24 : 0.19), dashZ - 0.28);
      steerPivot.rotation.x = isBus ? -0.62 : -0.3;
      if (isBike) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.76, 8), trimMat);
        bar.rotation.z = Math.PI / 2;
        steerPivot.add(bar);
      } else {
        const wheelR = isBus ? 0.22 : 0.158;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.023, 10, 26), trimMat);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14), interiorMat);
        hub.rotation.x = Math.PI / 2;
        const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 1.85, 0.026, 0.024), trimMat);
        const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.026, wheelR * 0.9, 0.024), trimMat);
        spoke2.position.y = -wheelR * 0.45;
        const topMarker = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.034, 0.03), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        topMarker.position.y = wheelR;
        steerPivot.add(rim, hub, spoke1, spoke2, topMarker);
      }
      cockpitGroup.add(steerPivot);

      if (!isBike) {
        const pillarH = isBus ? 1.08 : 0.74;
        [-dashW * 0.48, dashW * 0.48].forEach((px) => {
          const ap = new THREE.Mesh(new THREE.BoxGeometry(0.06, pillarH, 0.06), trimMat);
          ap.position.set(px, dashY + pillarH * 0.54, dashZ + 0.08);
          ap.rotation.z = px > 0 ? 0.14 : -0.14;
          cockpitGroup.add(ap);
        });
        const topHeader = new THREE.Mesh(new THREE.BoxGeometry(dashW * 1.05, 0.12, 0.26), trimMat);
        topHeader.position.set(0, dashY + pillarH * 0.98, dashZ + 0.04);
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.068, 0.035), trimMat);
        mir.position.set(0, oy + (isBus ? 0.34 : 0.22), dashZ + 0.02);
        cockpitGroup.add(topHeader, mir);
      }

      root.userData.steerWheel = steerPivot;
      root.userData.carCluster = {
        canvas: carClusterCanvas,
        ctx: carClusterCanvas.getContext('2d'),
        tex: carClusterTex,
        lastDraw: 0,
      };
    }

    bodyTilt.add(cockpitGroup);
    root.userData.cockpitGroup = cockpitGroup;
    root.userData.cockpitOffset = cockpitOffset;
  }

  root.userData.bodyTilt = bodyTilt;
  root.userData.wheels = wheels;
  root.userData.frontWheels = frontWheels;
  root.userData.brakeLights = brakeLights;
  root.userData.leftIndicators = leftIndicators;
  root.userData.rightIndicators = rightIndicators;
  root.userData.headlightSpotGroup = headlightSpotGroup;
  return root;
}
