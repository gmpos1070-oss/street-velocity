// V11 AAA Realistic 3D Human Protagonist — Seamless Ball-Jointed Anatomy, Executive Tailored Blazer Outfit,
// Sculpted Hands & Dress-Sneakers, Multi-Segment Counter-Rotating Spine/Pelvis/Clavicles, and
// Zero-Slip 5-Phase Biomechanical Gait (Walk, Fluid GTA Run, High-Knee Athletic Sprint & Jump)!
import * as THREE from 'three';
import {
  createHumanFaceTexture,
  createHeroJacketTexture,
  createHeroJeansTexture,
} from '../core/textures.js';
import { getVehicleHalfExtents, resolveCircleVsOBB } from '../core/obbCollision.js';

let cachedHumanMats = null;
function getHumanMaterials() {
  if (cachedHumanMats) return cachedHumanMats;
  const faceTex = createHumanFaceTexture();
  const jeansTex = createHeroJeansTexture();
  cachedHumanMats = {
    headMat: new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.52, metalness: 0.02 }),
    skinMat: new THREE.MeshStandardMaterial({ color: 0xc28a65, roughness: 0.52, metalness: 0.02 }),
    poloMat: new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.82, metalness: 0.02 }),
    poloCollarMat: new THREE.MeshStandardMaterial({ color: 0x2a2d32, roughness: 0.84, metalness: 0.02 }),
    buttonMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.6 }),
    shirtMat: new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.82, metalness: 0.02 }),
    blazerSolidMat: new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.82, metalness: 0.02 }),
    pantMat: new THREE.MeshStandardMaterial({ map: jeansTex, roughness: 0.8, metalness: 0.03 }),
    pantSolidMat: new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.82, metalness: 0.02 }),
    beltMat: new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.42, metalness: 0.2 }),
    buckleMat: new THREE.MeshStandardMaterial({ color: 0xd4d8e0, metalness: 0.85, roughness: 0.2 }),
    hairMat: new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.78 }),
    frameMat: new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.25, metalness: 0.5 }),
    lensMat: new THREE.MeshPhysicalMaterial({
      color: 0x254061,
      transparent: true,
      opacity: 0.18,
      roughness: 0.04,
      metalness: 0.15,
      clearcoat: 1.0,
    }),
    shoeUpperMat: new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.42, metalness: 0.1 }),
    shoeTrimMat: new THREE.MeshStandardMaterial({ color: 0x19d48b, roughness: 0.42 }),
    soleWhiteMat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 }),
    outsoleMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }),
  };
  return cachedHumanMats;
}

// Seamless closed-cap sculpted anatomical limb segments (pivot at (0,0,0), smooth curvature, zero gaps!)
let limbGeos = null;
function getLimbGeos() {
  if (limbGeos) return limbGeos;

  // Tailored trouser thigh (y: 0.04 down to -0.42)
  const thighGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.425),
    new THREE.Vector2(0.058, -0.415),
    new THREE.Vector2(0.066, -0.31),
    new THREE.Vector2(0.079, -0.16),
    new THREE.Vector2(0.086, -0.04),
    new THREE.Vector2(0.074, 0.035),
    new THREE.Vector2(0.001, 0.048),
  ], 18);

  // Tailored trouser shin/calf tapering neatly to ankle cuff (y: 0.03 down to -0.41)
  const shinGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.415),
    new THREE.Vector2(0.046, -0.405),
    new THREE.Vector2(0.053, -0.29),
    new THREE.Vector2(0.064, -0.14),
    new THREE.Vector2(0.059, -0.03),
    new THREE.Vector2(0.053, 0.025),
    new THREE.Vector2(0.001, 0.036),
  ], 18);

  // Tailored blazer upper sleeve (y: 0.03 down to -0.265)
  const upperArmGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.27),
    new THREE.Vector2(0.048, -0.26),
    new THREE.Vector2(0.055, -0.15),
    new THREE.Vector2(0.061, -0.04),
    new THREE.Vector2(0.054, 0.025),
    new THREE.Vector2(0.001, 0.035),
  ], 16);

  // Tailored blazer forearm sleeve tapering to crisp dress cuff (y: 0.025 down to -0.24)
  const forearmGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.245),
    new THREE.Vector2(0.037, -0.238),
    new THREE.Vector2(0.044, -0.14),
    new THREE.Vector2(0.049, -0.04),
    new THREE.Vector2(0.045, 0.02),
    new THREE.Vector2(0.001, 0.03),
  ], 16);

  limbGeos = { thighGeo, shinGeo, upperArmGeo, forearmGeo };
  return limbGeos;
}

let cachedShadowTex = null;
function createSoftShadowTex() {
  if (cachedShadowTex) return cachedShadowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.52)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  cachedShadowTex = new THREE.CanvasTexture(c);
  return cachedShadowTex;
}

function buildSculptedHead(m) {
  const headGroup = new THREE.Group();

  // Clean sculpted anatomical human cranium (natural oval proportion, ZERO floating chin/goatee pimples!)
  const headGeo = new THREE.SphereGeometry(0.126, 32, 24);
  headGeo.rotateY(-Math.PI / 2);
  const head = new THREE.Mesh(headGeo, m.headMat);
  head.scale.set(0.85, 1.08, 0.94);
  head.castShadow = true;
  headGroup.add(head);

  // Subtle sculpted nose bridge & tip
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.024, 6, 10), m.skinMat);
  noseBridge.rotation.x = -0.22;
  noseBridge.position.set(0, -0.005, 0.116);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), m.skinMat);
  noseTip.scale.set(1.06, 0.82, 0.9);
  noseTip.position.set(0, -0.022, 0.123);
  headGroup.add(noseBridge, noseTip);

  // Natural contoured ears
  [-0.106, 0.106].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.024, 6, 8), m.skinMat);
    ear.scale.set(0.55, 1.0, 0.78);
    ear.position.set(ex, -0.002, -0.006);
    headGroup.add(ear);
  });

  // Sleek thin rectangular black-framed eyeglasses (matches user portrait cleanly — ZERO double glasses!)
  const glasses = new THREE.Group();
  [-0.038, 0.038].forEach((gx) => {
    const topR = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.0055, 0.008), m.frameMat);
    topR.position.set(gx, 0.028, 0.121);
    const botR = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.0045, 0.008), m.frameMat);
    botR.position.set(gx, 0.0, 0.121);
    const outR = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.03, 0.008), m.frameMat);
    outR.position.set(gx + (gx > 0 ? 0.025 : -0.025), 0.014, 0.121);
    const inR = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.028, 0.008), m.frameMat);
    inR.position.set(gx + (gx > 0 ? -0.024 : 0.024), 0.014, 0.121);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.024), m.lensMat);
    lens.position.set(gx, 0.014, 0.12);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.122), m.frameMat);
    arm.position.set(gx > 0 ? 0.088 : -0.088, 0.02, 0.06);
    glasses.add(topR, botR, outR, inR, lens, arm);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.005, 0.008), m.frameMat);
  bridge.position.set(0, 0.022, 0.122);
  glasses.add(bridge);
  headGroup.add(glasses);

  // Layered wavy dark hair positioned PROPERLY ABOVE the forehead hairline (NEVER covers forehead like a beanie!)
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.128, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    m.hairMat
  );
  hairBack.scale.set(0.88, 1.04, 0.97);
  hairBack.rotation.x = -0.44; // Tilted cleanly back so forehead & eyebrows are 100% uncovered!
  hairBack.position.set(0, 0.016, -0.018);
  headGroup.add(hairBack);

  // Sculpted natural wavy top hair volume (matches user's styled wavy dark hair!)
  [
    { x: -0.036, y: 0.122, z: 0.026, rx: 0.15, rz: 0.35, r: 0.038, l: 0.06 },
    { x: 0.012, y: 0.13, z: 0.034, rx: 0.08, rz: -0.25, r: 0.04, l: 0.068 },
    { x: 0.052, y: 0.118, z: 0.018, rx: -0.1, rz: -0.45, r: 0.035, l: 0.055 },
    { x: -0.01, y: 0.125, z: -0.028, rx: -0.25, rz: 0.1, r: 0.042, l: 0.065 },
  ].forEach((tuft) => {
    const w = new THREE.Mesh(new THREE.CapsuleGeometry(tuft.r, tuft.l, 7, 12), m.hairMat);
    w.rotation.set(tuft.rx, 0.2, Math.PI / 2 + tuft.rz);
    w.scale.set(0.65, 1.0, 0.85);
    w.position.set(tuft.x, tuft.y, tuft.z);
    headGroup.add(w);
  });

  // Clean tapered back nape hair
  const backTaper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.104, 0.082, 0.095, 18, 1, false, Math.PI * 0.6, Math.PI * 0.8),
    m.hairMat
  );
  backTaper.position.set(0, -0.008, -0.018);
  headGroup.add(backTaper);

  return headGroup;
}

// Biomechanical 5-keypose human gait sampler with smooth cosine interpolation!
// u in [0, 1): 0.00 = Heel Strike, 0.16 = Weight Cushion, 0.42 = Toe-Off Push, 0.66 = Heel-Kick Swing, 0.85 = High-Knee Reach
const WALK_KEYS = [
  { u: 0.00, thigh: -0.44, knee: 0.08, ankle: -0.18, bob: -0.008 },
  { u: 0.16, thigh: -0.10, knee: 0.22, ankle:  0.04, bob: -0.020 },
  { u: 0.42, thigh:  0.44, knee: 0.10, ankle:  0.26, bob:  0.016 },
  { u: 0.66, thigh:  0.04, knee: 0.76, ankle:  0.08, bob: -0.012 },
  { u: 0.85, thigh: -0.50, knee: 0.42, ankle: -0.10, bob:  0.010 },
  { u: 1.00, thigh: -0.44, knee: 0.08, ankle: -0.18, bob: -0.008 },
];

const SPRINT_KEYS = [
  { u: 0.00, thigh: -0.82, knee: 0.18, ankle: -0.14, bob: -0.014 },
  { u: 0.16, thigh: -0.14, knee: 0.36, ankle:  0.10, bob: -0.036 },
  { u: 0.40, thigh:  0.78, knee: 0.14, ankle:  0.40, bob:  0.034 },
  { u: 0.65, thigh: -0.10, knee: 1.38, ankle:  0.18, bob:  0.006 },
  { u: 0.85, thigh: -1.02, knee: 0.82, ankle: -0.12, bob:  0.028 },
  { u: 1.00, thigh: -0.82, knee: 0.18, ankle: -0.14, bob: -0.014 },
];

function sampleKeys(keys, u) {
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1].u) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const span = Math.max(0.0001, b.u - a.u);
  const rawT = THREE.MathUtils.clamp((u - a.u) / span, 0, 1);
  const t = 0.5 - 0.5 * Math.cos(rawT * Math.PI); // Smooth C1 cosine ease (zero robotic linear snaps!)
  return {
    thigh: THREE.MathUtils.lerp(a.thigh, b.thigh, t),
    knee: THREE.MathUtils.lerp(a.knee, b.knee, t),
    ankle: THREE.MathUtils.lerp(a.ankle, b.ankle, t),
    bob: THREE.MathUtils.lerp(a.bob, b.bob, t),
  };
}

function sampleHumanGait(u, runAmt) {
  const w = sampleKeys(WALK_KEYS, u);
  const s = sampleKeys(SPRINT_KEYS, u);
  return {
    thigh: THREE.MathUtils.lerp(w.thigh, s.thigh, runAmt),
    knee: THREE.MathUtils.lerp(w.knee, s.knee, runAmt),
    ankle: THREE.MathUtils.lerp(w.ankle, s.ankle, runAmt),
    bob: THREE.MathUtils.lerp(w.bob, s.bob, runAmt),
  };
}

// Lightweight Seated Driver for open vehicles (Motorcycle, CNG, Rickshaw, Jeep, Helicopter)
export function createSeatedDriverMesh(pose = 'car') {
  const m = getHumanMaterials();
  const g = new THREE.Group();

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.158, 0.34, 8, 14), m.shirtMat);
  torso.scale.set(1.12, 1.0, 0.68);
  torso.position.y = 0.32;
  torso.rotation.x = pose === 'bike' ? 0.34 : 0.08;
  g.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.09, 12), m.skinMat);
  neck.position.set(0, 0.58, pose === 'bike' ? 0.09 : 0.02);
  g.add(neck);

  const head = buildSculptedHead(m);
  head.position.set(0, 0.715, pose === 'bike' ? 0.12 : 0.03);
  g.add(head);

  [-1, 1].forEach((side) => {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.32, 6, 10), m.blazerSolidMat);
    sleeve.position.set(side * 0.21, 0.4, pose === 'bike' ? 0.22 : 0.16);
    sleeve.rotation.x = Math.PI / 2 - (pose === 'bike' ? 0.12 : 0.28);
    sleeve.rotation.z = side * (pose === 'bike' ? 0.16 : 0.22);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), m.skinMat);
    hand.scale.set(0.85, 0.7, 1.25);
    hand.position.set(side * 0.18, 0.36, pose === 'bike' ? 0.4 : 0.33);
    g.add(sleeve, hand);

    if (pose === 'bike') {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.28, 6, 10), m.pantSolidMat);
      thigh.position.set(side * 0.17, 0.06, 0.12);
      thigh.rotation.x = Math.PI / 2 + 0.35;
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.3, 6, 10), m.pantSolidMat);
      shin.position.set(side * 0.18, -0.18, 0.18);
      shin.rotation.x = -0.3;
      g.add(thigh, shin);
    }
  });

  return g;
}

export class PlayerCharacter {
  constructor(scene, city) {
    this.scene = scene;
    this.city = city;
    this.active = false;
    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.rotY = 0;
    this.turnRateSmooth = 0;
    this.walkPhase = 0;
    this.idlePhase = 0;
    this.speed = 0;
    this.velY = 0;
    this.onGround = true;
    this.sprinting = false;
    this.walkingSlow = false;
    this.aimWeapon = null;
    this.aimBlend = 0;
    this.recoil = 0;
    this.landSquash = 0;
    this.entering = null;

    this.mesh = this._buildHumanMesh();
    this.mesh.visible = false;
    this.scene.add(this.mesh);
  }

  _buildHumanMesh() {
    const root = new THREE.Group();
    const m = getHumanMaterials();
    const lg = getLimbGeos();

    // Soft ground contact shadow directly under shoes
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.92),
      new THREE.MeshBasicMaterial({
        map: createSoftShadowTex(),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.04;
    root.add(sh);
    this.shadowBlob = sh;

    // 1. PELVIS / HIPS ROOT (y = 0.91m — exact sum of thigh 0.42 + shin 0.415 + shoe sole 0.075 = 0.91m!)
    this.bodyRoot = new THREE.Group();
    this.bodyRoot.position.y = 0.91;
    root.add(this.bodyRoot);

    this.pelvisGroup = new THREE.Group();
    this.bodyRoot.add(this.pelvisGroup);

    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 16), m.pantSolidMat);
    pelvis.scale.set(1.06, 0.78, 0.72);
    pelvis.position.y = -0.01;
    pelvis.castShadow = true;
    this.pelvisGroup.add(pelvis);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.165, 0.042, 22), m.beltMat);
    belt.scale.set(1.06, 1.0, 0.72);
    belt.position.y = 0.045;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.044, 0.018), m.buckleMat);
    buckle.position.set(0, 0.045, 0.118);
    this.pelvisGroup.add(belt, buckle);

    // 2. LOWER WAIST / SPINE SEGMENT (clean dark-charcoal Polo shirt hem — ZERO blazer Z-fighting!)
    this.waistGroup = new THREE.Group();
    this.waistGroup.position.y = 0.05;
    this.bodyRoot.add(this.waistGroup);

    const poloHem = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.168, 0.18, 24), m.poloMat);
    poloHem.scale.set(1.08, 1.0, 0.72);
    poloHem.position.y = 0.01;
    poloHem.castShadow = true;
    this.waistGroup.add(poloHem);

    // 3. UPPER CHEST / RIB-CAGE (Fitted Dark-Charcoal Collared Polo Shirt matching user portrait!)
    this.torso = new THREE.Group();
    this.torso.position.y = 0.08;
    this.waistGroup.add(this.torso);

    const chestPts = [
      new THREE.Vector2(0.001, -0.02),
      new THREE.Vector2(0.152, 0.0),
      new THREE.Vector2(0.16, 0.14),
      new THREE.Vector2(0.186, 0.28),
      new THREE.Vector2(0.198, 0.39),
      new THREE.Vector2(0.155, 0.46),
      new THREE.Vector2(0.072, 0.502),
      new THREE.Vector2(0.001, 0.508),
    ];
    const chestGeo = new THREE.LatheGeometry(chestPts, 26);
    chestGeo.scale(1.12, 1.0, 0.72);
    const chestMesh = new THREE.Mesh(chestGeo, m.poloMat);
    chestMesh.castShadow = true;
    this.torso.add(chestMesh);

    // Clean Polo Placket + 2 Subtle Buttons + Folded Polo Collar (NO Z-fighting!)
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.15, 0.016), m.poloCollarMat);
    placket.position.set(0, 0.405, 0.132);
    placket.rotation.x = -0.14;
    const btn1 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10), m.buttonMat);
    btn1.rotation.x = Math.PI / 2;
    btn1.position.set(0, 0.43, 0.142);
    const btn2 = btn1.clone();
    btn2.position.set(0, 0.385, 0.146);
    const poloCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.074, 0.018, 8, 22, Math.PI * 1.65),
      m.poloCollarMat
    );
    poloCollar.rotation.x = Math.PI / 2;
    poloCollar.rotation.z = Math.PI * 0.675;
    poloCollar.position.set(0, 0.495, -0.002);
    this.torso.add(placket, btn1, btn2, poloCollar);

    // Neck + Sculpted Human Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.13, 18), m.skinMat);
    neck.position.set(0, 0.552, 0.004);
    this.torso.add(neck);

    this.headGroup = buildSculptedHead(m);
    this.headGroup.position.set(0, 0.688, 0.008);
    this.torso.add(this.headGroup);

    // 4. SEAMLESS BALL-JOINTED ATHLETIC ARMS (Short Polo Sleeve -> Bare Muscular Forearm -> Wrist Watch -> Sculpted Hand!)
    const buildArm = (side) => {
      const clavicle = new THREE.Group();
      clavicle.position.set(side * 0.198, 0.386, 0);

      const shoulder = new THREE.Group();
      clavicle.add(shoulder);

      // Short-sleeve charcoal polo deltoid + half-bicep sleeve
      const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), m.poloMat);
      deltoid.scale.set(0.95, 0.98, 0.96);
      deltoid.castShadow = true;
      shoulder.add(deltoid);

      const shortSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.15, 16), m.poloMat);
      shortSleeve.position.y = -0.078;
      shortSleeve.castShadow = true;
      const lowerBicep = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.135, 16), m.skinMat);
      lowerBicep.position.y = -0.2;
      lowerBicep.castShadow = true;
      shoulder.add(shortSleeve, lowerBicep);

      // Seamless bare skin elbow & athletic forearm!
      const elbow = new THREE.Group();
      elbow.position.y = -0.258;
      const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.043, 14, 10), m.skinMat);
      elbow.add(elbowBall);

      const foreArm = new THREE.Mesh(lg.forearmGeo, m.skinMat);
      foreArm.castShadow = true;
      elbow.add(foreArm);

      // Sleek matte-black watch on left wrist (side > 0)
      if (side > 0) {
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 14), m.beltMat);
        strap.position.y = -0.236;
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.008, 12), m.buckleMat);
        dial.rotation.z = Math.PI / 2;
        dial.position.set(0.034, -0.236, 0);
        elbow.add(strap, dial);
      }

      // Organic sculpted human hand (wrist ball + contoured oval palm + curved natural fingers + thumb — ZERO boxes!)
      const wrist = new THREE.Group();
      wrist.position.y = -0.256;

      const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), m.skinMat);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), m.skinMat);
      palm.scale.set(0.68, 1.18, 0.96);
      palm.position.set(0, -0.034, 0.006);

      const fingerCurl = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.034, 6, 10), m.skinMat);
      fingerCurl.scale.set(0.65, 1.0, 0.95);
      fingerCurl.position.set(0, -0.076, 0.016);
      fingerCurl.rotation.x = -0.45; // Natural relaxed inward curl

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.028, 5, 8), m.skinMat);
      thumb.position.set(side * -0.012, -0.038, 0.034);
      thumb.rotation.x = -0.52;
      thumb.rotation.z = side * 0.25;

      wrist.add(wristJoint, palm, fingerCurl, thumb);
      elbow.add(wrist);
      shoulder.add(elbow);

      return { clavicle, shoulder, elbow, wrist };
    };

    const lArm = buildArm(1);
    const rArm = buildArm(-1);
    this.leftClavicle = lArm.clavicle;
    this.leftArm = lArm.shoulder;
    this.leftElbow = lArm.elbow;
    this.rightClavicle = rArm.clavicle;
    this.rightArm = rArm.shoulder;
    this.rightElbow = rArm.elbow;
    this.rightWrist = rArm.wrist;
    this.torso.add(this.leftClavicle, this.rightClavicle);

    // 5. SEAMLESS BALL-JOINTED LEGS & SCULPTED MODERN DRESS-SNEAKERS
    const buildLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.104, -0.015, 0);

      const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 10), m.pantSolidMat);
      hip.add(hipBall);

      const thigh = new THREE.Mesh(lg.thighGeo, m.pantMat);
      thigh.castShadow = true;
      hip.add(thigh);

      // Seamless spherical knee joint (ZERO notches or flat edges even at 135° sprint bend!)
      const knee = new THREE.Group();
      knee.position.y = -0.415;
      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.057, 16, 12), m.pantSolidMat);
      knee.add(kneeCap);

      const shin = new THREE.Mesh(lg.shinGeo, m.pantMat);
      shin.castShadow = true;
      knee.add(shin);

      // Ankle + Sculpted Ergonomic Sneaker / Executive Smart-Shoe
      const ankle = new THREE.Group();
      ankle.position.y = -0.41;

      const ankleBall = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), m.pantSolidMat);
      ankleBall.position.y = 0.008;
      ankle.add(ankleBall);

      // Contoured shoe upper (heel counter + sleek vamp + rounded toe box)
      const heelCup = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), m.shoeUpperMat);
      heelCup.scale.set(0.96, 0.92, 1.15);
      heelCup.position.set(0, -0.018, -0.008);

      const vamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.115, 8, 14), m.shoeUpperMat);
      vamp.rotation.x = Math.PI / 2 + 0.08;
      vamp.scale.set(1.02, 1.0, 0.72);
      vamp.position.set(0, -0.025, 0.058);
      vamp.castShadow = true;

      const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.045, 6, 8), m.shoeUpperMat);
      tongue.rotation.x = 0.55;
      tongue.position.set(0, 0.005, 0.036);

      const sideStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.075, 4, 8), m.shoeTrimMat);
      sideStripe.rotation.x = Math.PI / 2 + 0.15;
      sideStripe.position.set(side * 0.044, -0.022, 0.042);

      // Cushioned white midsole + dark rubber outsole (bottom sits cleanly at y = -0.068 -> ground y = 0!)
      const midsole = new THREE.Mesh(new THREE.CapsuleGeometry(0.047, 0.145, 8, 14), m.soleWhiteMat);
      midsole.rotation.x = Math.PI / 2;
      midsole.scale.set(1.02, 1.0, 0.34);
      midsole.position.set(0, -0.048, 0.052);

      const outsole = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.146, 8, 12), m.outsoleMat);
      outsole.rotation.x = Math.PI / 2;
      outsole.scale.set(1.0, 1.0, 0.16);
      outsole.position.set(0, -0.061, 0.052);

      ankle.add(heelCup, vamp, tongue, sideStripe, midsole, outsole);
      knee.add(ankle);
      hip.add(knee);

      return { hip, knee, ankle };
    };

    const lLeg = buildLeg(1);
    const rLeg = buildLeg(-1);
    this.leftLeg = lLeg.hip;
    this.leftKnee = lLeg.knee;
    this.leftAnkle = lLeg.ankle;
    this.rightLeg = rLeg.hip;
    this.rightKnee = rLeg.knee;
    this.rightAnkle = rLeg.ankle;
    this.pelvisGroup.add(this.leftLeg, this.rightLeg);

    root.scale.setScalar(1.04);
    return root;
  }

  spawnAt(x, y, z, rotY) {
    this.active = true;
    this.entering = null;
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.rotY = rotY;
    this.speed = 0;
    this.velY = 0;
    this.onGround = true;
    this.landSquash = 0;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = rotY;
    this.mesh.visible = true;
  }

  startEnterGlide(targetX, targetZ, onComplete) {
    this.entering = { x: targetX, z: targetZ, timer: 0.34, onComplete };
  }

  hide() {
    this.active = false;
    this.entering = null;
    this.mesh.visible = false;
  }

  getRadius() {
    return 0.54;
  }

  update(dt, controls, cameraYaw, queryColliders, getSurfaceHeight, vehicleObstacles = []) {
    if (!this.active) return;

    // Smooth GTA vehicle-entry step-in glide toward the vehicle's SIDE DOOR (never walks inside the vehicle mesh!)
    if (this.entering) {
      const e = this.entering;
      e.timer -= dt;
      const dx = e.x - this.position.x;
      const dz = e.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.08) {
        const ang = Math.atan2(dx, dz);
        let diff = ang - this.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.rotY += diff * Math.min(1, dt * 18);
      }
      this.position.x = THREE.MathUtils.lerp(this.position.x, e.x, Math.min(1, dt * 11));
      this.position.z = THREE.MathUtils.lerp(this.position.z, e.z, Math.min(1, dt * 11));
      this.speed = 4.6;
      this._animateBody(dt, 0);
      this.mesh.position.copy(this.position);
      this.mesh.rotation.y = this.rotY;
      if (e.timer <= 0 || dist < 0.36) {
        const cb = e.onComplete;
        this.entering = null;
        if (cb) cb();
      }
      return;
    }

    // 3-Tier Fast Athletic GTA VI Locomotion:
    // - Alt / Walk key = Brisk Executive Walk (4.2 m/s)
    // - Normal WASD = Fast Athletic Run (10.2 m/s)
    // - Shift / Mobile Nitro = High-Speed Turbo Sprint (17.8 m/s!)
    this.walkingSlow = !!controls.walk;
    this.sprinting = !!(controls.sprint || controls.nitro) && !this.walkingSlow;
    const maxMoveSpeed = this.walkingSlow ? 4.2 : this.sprinting ? 17.8 : 10.2;

    const joyMag = controls.joyMag || 0;
    const useJoy = joyMag > 0.08;
    const forwardIn = useJoy ? controls.joyY : ((controls.throttle ? 1 : 0) - (controls.brake ? 1 : 0));
    const strafeIn = useJoy ? controls.joyX : controls.steer;
    const analogScale = useJoy ? Math.min(1, joyMag) : 1;
    let turnDiff = 0;

    if (Math.abs(forwardIn) > 0.04 || Math.abs(strafeIn) > 0.04) {
      const moveAngle = cameraYaw + Math.atan2(strafeIn, forwardIn);
      let diff = moveAngle - this.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turnDiff = diff;
      // Snappy Free Fire-style 360° athletic turn rate
      const maxTurnSpeed = this.sprinting ? 14.5 : 16.5;
      this.rotY += THREE.MathUtils.clamp(diff, -maxTurnSpeed * dt, maxTurnSpeed * dt);

      const targetSpeed = maxMoveSpeed * (this.sprinting ? 1 : Math.max(0.35, analogScale));
      const accelRate = this.sprinting ? 13.0 : 14.5;
      const targetVx = Math.sin(moveAngle) * targetSpeed;
      const targetVz = Math.cos(moveAngle) * targetSpeed;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, 1 - Math.exp(-accelRate * dt));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVz, 1 - Math.exp(-accelRate * dt));
    } else {
      const decelRate = 10.5;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, 0, 1 - Math.exp(-decelRate * dt));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, 0, 1 - Math.exp(-decelRate * dt));
    }

    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
    this.turnRateSmooth = THREE.MathUtils.lerp(
      this.turnRateSmooth,
      THREE.MathUtils.clamp(turnDiff, -1.1, 1.1),
      1 - Math.exp(-9 * dt)
    );

    // Athletic Jump on Space
    if (controls.handbrake && this.onGround) {
      this.velY = 7.4;
      this.onGround = false;
    }

    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;

    const b = this.city.bounds;
    this.position.x = THREE.MathUtils.clamp(this.position.x, b.minX, b.maxX);
    this.position.z = THREE.MathUtils.clamp(this.position.z, b.minZ, b.maxZ);

    // Solid Spatial Hash collision check + Real Water Swimming Detection!
    const nearby = queryColliders ? queryColliders(this.position.x, this.position.z, 3) : [];
    const r = this.getRadius();
    let inWaterNow = false;
    for (let i = 0; i < nearby.length; i++) {
      const c = nearby[i];
      if (c.kind === 'water') {
        if (this.position.x > c.minX && this.position.x < c.maxX && this.position.z > c.minZ && this.position.z < c.maxZ) {
          inWaterNow = true;
        }
        continue; // Human can enter & swim freely in Hatirjheel Lake & Buriganga River!
      }
      if (this.position.y > (c.height || 10) - 0.3) continue;
      const cx = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
      const dx = this.position.x - cx;
      const dz = this.position.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < r * r) {
        const d = Math.sqrt(dSq) || 0.001;
        this.position.x += (dx / d) * (r - d);
        this.position.z += (dz / d) * (r - d);
      }
    }
    this.inWater = inWaterNow && this.position.y < 1.2;

    // 100% Solid Oriented Bounding-Box (OBB) Collision against ALL Vehicles (Player Car, Parked Cars, Traffic & Police)!
    // Human NEVER clips or walks inside any vehicle body!
    for (let i = 0; i < vehicleObstacles.length; i++) {
      const vo = vehicleObstacles[i];
      if (!vo || Math.abs(this.position.y - (vo.y || 0)) > 2.6) continue;
      const ext = getVehicleHalfExtents(vo.type);
      const hit = resolveCircleVsOBB(this.position.x, this.position.z, r, vo.x, vo.z, vo.rotY, ext.hw, ext.hl);
      if (hit) {
        this.position.x += hit.nx * hit.overlap;
        this.position.z += hit.nz * hit.overlap;
        const vn = this.velocity.x * hit.nx + this.velocity.z * hit.nz;
        if (vn < 0) {
          this.velocity.x -= hit.nx * vn;
          this.velocity.z -= hit.nz * vn;
        }
      }
    }

    // Gravity, Water Buoyancy Swimming & Ground / Flyover height!
    const wasAirborne = !this.onGround;
    const groundY = getSurfaceHeight ? getSurfaceHeight(this.position.x, this.position.z, this.position.y) : 0;
    if (this.inWater) {
      this.velocity.multiplyScalar(Math.max(0.75, 1 - dt * 1.4));
      const swimY = -0.68 + Math.sin(performance.now() * 0.004) * 0.06;
      this.position.y = THREE.MathUtils.lerp(this.position.y, swimY, 1 - Math.exp(-7 * dt));
      this.velY = 0;
      this.onGround = true;
    } else {
      this.velY -= 20.0 * dt;
      this.position.y += this.velY * dt;
      if (this.position.y <= groundY) {
        if (wasAirborne && this.velY < -3) {
          this.landSquash = Math.min(0.11, Math.abs(this.velY) * 0.012);
        }
        this.position.y = groundY;
        this.velY = 0;
        this.onGround = true;
      }
    }
    this.landSquash = THREE.MathUtils.lerp(this.landSquash, 0, 1 - Math.exp(-12 * dt));

    if (this.shadowBlob) {
      this.shadowBlob.visible = !this.inWater;
      const airH = Math.max(0, this.position.y - groundY);
      this.shadowBlob.position.y = 0.04 - airH;
      const sScale = Math.max(0.45, 1 - airH * 0.14);
      this.shadowBlob.scale.setScalar(sScale);
    }

    if (this.inWater) {
      this._animateSwim(dt);
    } else {
      this.bodyRoot.rotation.x = THREE.MathUtils.lerp(this.bodyRoot.rotation.x, 0, 1 - Math.exp(-10 * dt));
      this._animateBody(dt, this.turnRateSmooth);
      this._applyAimPose(dt);
      this._applyMeleePose(dt);
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotY;
  }

  _animateSwim(dt) {
    const moving = this.speed > 0.6;
    this.walkPhase += dt * (moving ? 5.8 : 2.6);
    const p = this.walkPhase;
    const blend = 1 - Math.exp(-9 * dt);
    this.bodyRoot.rotation.x = THREE.MathUtils.lerp(this.bodyRoot.rotation.x, moving ? 1.24 : 0.25, blend);
    this.bodyRoot.position.y = 0.91;
    this.headGroup.rotation.x = THREE.MathUtils.lerp(this.headGroup.rotation.x, moving ? -0.92 : 0, blend);
    // Freestyle arm strokes & flutter kick
    this.leftArm.rotation.x = moving ? -Math.PI + Math.sin(p) * 1.45 : -0.4 + Math.sin(p) * 0.35;
    this.rightArm.rotation.x = moving ? -Math.PI - Math.sin(p) * 1.45 : -0.4 - Math.sin(p) * 0.35;
    this.leftArm.rotation.z = 0.25;
    this.rightArm.rotation.z = -0.25;
    this.leftElbow.rotation.x = moving ? -0.45 : -0.6;
    this.rightElbow.rotation.x = moving ? -0.45 : -0.6;
    this.leftLeg.rotation.x = Math.sin(p * 2.0) * (moving ? 0.38 : 0.18);
    this.rightLeg.rotation.x = -Math.sin(p * 2.0) * (moving ? 0.38 : 0.18);
    this.leftKnee.rotation.x = 0.25;
    this.rightKnee.rotation.x = 0.25;
  }

  triggerMelee() {
    this.meleeMove = ((this.meleeMove || 0) + 1) % 3; // 0 = Right Hook, 1 = Left Jab, 2 = Uppercut
    this.meleeTimer = 0.32;
  }

  triggerKick() {
    this.meleeMove = 3; // Heavy Roundhouse / Front Kick!
    this.meleeTimer = 0.42;
  }

  _applyMeleePose(dt) {
    if (this.guarding && (!this.meleeTimer || this.meleeTimer <= 0)) {
      // Martial Arts Guard / Block Stance (both forearms raised protecting head)
      const g = 1 - Math.exp(-14 * dt);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -1.18, g);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -1.18, g);
      this.leftElbow.rotation.x = THREE.MathUtils.lerp(this.leftElbow.rotation.x, -1.45, g);
      this.rightElbow.rotation.x = THREE.MathUtils.lerp(this.rightElbow.rotation.x, -1.45, g);
      return;
    }
    if (!this.meleeTimer || this.meleeTimer <= 0) return;
    this.meleeTimer = Math.max(0, this.meleeTimer - dt);
    const dur = this.meleeMove === 3 ? 0.42 : 0.32;
    const t = Math.sin((this.meleeTimer / dur) * Math.PI);
    if (this.meleeMove === 0) {
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -1.62, t);
      this.rightElbow.rotation.x = THREE.MathUtils.lerp(this.rightElbow.rotation.x, -0.25, t);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, 0.52, t);
    } else if (this.meleeMove === 1) {
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -1.58, t);
      this.leftElbow.rotation.x = THREE.MathUtils.lerp(this.leftElbow.rotation.x, -0.25, t);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, -0.48, t);
    } else if (this.meleeMove === 2) {
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -1.95, t);
      this.rightElbow.rotation.x = THREE.MathUtils.lerp(this.rightElbow.rotation.x, -1.15, t);
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, -0.22, t);
    } else {
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -1.52, t);
      this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0.12, t);
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, -0.24, t);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, -0.35, t);
    }
  }

  // Two-handed firing stance when a weapon is drawn (arms raised forward, recoil kick on each shot)
  _applyAimPose(dt) {
    const target = this.aimWeapon ? 1 : 0;
    this.aimBlend = THREE.MathUtils.lerp(this.aimBlend, target, 1 - Math.exp(-12 * dt));
    this.recoil = Math.max(0, this.recoil - dt * 9);
    const k = this.aimBlend;
    if (k < 0.02) return;
    const rifle = this.aimWeapon === 'rifle';
    const L = THREE.MathUtils.lerp;
    this.rightArm.rotation.x = L(this.rightArm.rotation.x, -1.42 + this.recoil * 0.16, k);
    this.rightArm.rotation.y = L(this.rightArm.rotation.y, 0, k);
    this.rightArm.rotation.z = L(this.rightArm.rotation.z, 0.12, k);
    this.rightElbow.rotation.x = L(this.rightElbow.rotation.x, -0.1 - this.recoil * 0.12, k);
    this.leftArm.rotation.x = L(this.leftArm.rotation.x, rifle ? -1.2 : -1.34, k);
    this.leftArm.rotation.y = L(this.leftArm.rotation.y, 0, k);
    this.leftArm.rotation.z = L(this.leftArm.rotation.z, rifle ? -0.2 : -0.36, k);
    this.leftElbow.rotation.x = L(this.leftElbow.rotation.x, rifle ? -0.35 : -0.15, k);
    this.torso.rotation.x = L(this.torso.rotation.x, 0.05, k * 0.6);
  }

  _animateBody(dt, turnLean) {
    const absSpd = this.speed;
    const blend = 1 - Math.exp(-14 * dt);

    if (!this.onGround) {
      // Dynamic athletic jump arc pose (lead knee up, rear leg trailing, arms balanced)
      const rise = THREE.MathUtils.clamp(this.velY / 7.4, -1, 1);
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -0.68 - rise * 0.18, blend);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0.34 - rise * 0.1, blend);
      this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, 0.92, blend);
      this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0.56, blend);
      this.leftAnkle.rotation.x = THREE.MathUtils.lerp(this.leftAnkle.rotation.x, 0.18, blend);
      this.rightAnkle.rotation.x = THREE.MathUtils.lerp(this.rightAnkle.rotation.x, 0.25, blend);

      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.65, blend);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, 0.25, blend);
      this.leftArm.rotation.z = THREE.MathUtils.lerp(this.leftArm.rotation.z, 0.22, blend);
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, -0.22, blend);
      this.leftElbow.rotation.x = THREE.MathUtils.lerp(this.leftElbow.rotation.x, -0.85, blend);
      this.rightElbow.rotation.x = THREE.MathUtils.lerp(this.rightElbow.rotation.x, -0.75, blend);
      this.waistGroup.rotation.x = THREE.MathUtils.lerp(this.waistGroup.rotation.x, 0.12, blend);
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0.08, blend);
      return;
    }

    if (absSpd > 0.22) {
      // Smooth blend between Executive Walk (0) -> GTA Run (0.58) -> Full Athletic Sprint (1.0)
      const runAmt = THREE.MathUtils.clamp((absSpd - 2.3) / 7.8, 0, 1);
      const moveWeight = THREE.MathUtils.clamp(absSpd / 1.6, 0, 1);

      // Exact zero-slip stride phase advance matched to real world meters traveled!
      const strideMeters = THREE.MathUtils.lerp(1.48, 2.68, runAmt);
      this.walkPhase = (this.walkPhase + (absSpd / strideMeters) * dt) % 1.0;

      const uL = this.walkPhase;
      const uR = (this.walkPhase + 0.5) % 1.0;
      const poseL = sampleHumanGait(uL, runAmt);
      const poseR = sampleHumanGait(uR, runAmt);

      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, poseL.thigh * moveWeight, blend);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, poseR.thigh * moveWeight, blend);
      this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, poseL.knee * moveWeight + this.landSquash * 2.2, blend);
      this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, poseR.knee * moveWeight + this.landSquash * 2.2, blend);
      this.leftAnkle.rotation.x = THREE.MathUtils.lerp(this.leftAnkle.rotation.x, poseL.ankle * moveWeight, blend);
      this.rightAnkle.rotation.x = THREE.MathUtils.lerp(this.rightAnkle.rotation.x, poseR.ankle * moveWeight, blend);

      // Subtle natural hip adduction so feet track along a clean human centerline
      this.leftLeg.rotation.z = -0.025;
      this.rightLeg.rotation.z = 0.025;

      // Contra-lateral Arm Swing & Athletic Elbow Pump (left arm swings forward when right leg steps forward!)
      const cycleAngle = uL * Math.PI * 2;
      const armWave = Math.cos(cycleAngle); // +1 when uL=0 (left leg forward -> left arm BACK +X rot)
      const armAmp = (0.34 + runAmt * 0.54) * moveWeight;

      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, armWave * armAmp, blend);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -armWave * armAmp, blend);

      // Natural slight outward shoulder clearance + inward forearm cross-body pump when running!
      const armOut = 0.06 + runAmt * 0.05;
      this.leftArm.rotation.z = THREE.MathUtils.lerp(this.leftArm.rotation.z, armOut - Math.max(0, -armWave) * 0.08 * runAmt, blend);
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, -armOut + Math.max(0, armWave) * 0.08 * runAmt, blend);
      this.leftArm.rotation.y = THREE.MathUtils.lerp(this.leftArm.rotation.y, Math.max(0, -armWave) * (0.12 + runAmt * 0.18), blend);
      this.rightArm.rotation.y = THREE.MathUtils.lerp(this.rightArm.rotation.y, -Math.max(0, armWave) * (0.12 + runAmt * 0.18), blend);

      // Dynamic elbow bend: relaxed ~18° in walk, pumping 80°–112° in run/sprint (tighter on forward upswing!)
      const baseElbow = -(0.22 + runAmt * 1.12) * moveWeight;
      const lUpswing = Math.max(0, -armWave) * (0.14 + runAmt * 0.32);
      const rUpswing = Math.max(0, armWave) * (0.14 + runAmt * 0.32);
      this.leftElbow.rotation.x = THREE.MathUtils.lerp(this.leftElbow.rotation.x, baseElbow - lUpswing, blend);
      this.rightElbow.rotation.x = THREE.MathUtils.lerp(this.rightElbow.rotation.x, baseElbow - rUpswing, blend);

      // Clavicle roll & subtle shoulder lift
      this.leftClavicle.rotation.y = -armWave * (0.04 + runAmt * 0.06);
      this.rightClavicle.rotation.y = armWave * (0.04 + runAmt * 0.06);

      // Contra-lateral Pelvic Twist vs Thoracic Chest Counter-Twist (signature real-human mocap look!)
      const hipTwist = -armWave * (0.08 + runAmt * 0.08) * moveWeight;
      const hipDrop = Math.sin(cycleAngle) * (0.036 + runAmt * 0.024) * moveWeight;
      this.pelvisGroup.rotation.y = THREE.MathUtils.lerp(this.pelvisGroup.rotation.y, hipTwist, blend);
      this.pelvisGroup.rotation.z = THREE.MathUtils.lerp(this.pelvisGroup.rotation.z, hipDrop, blend);

      this.waistGroup.rotation.y = THREE.MathUtils.lerp(this.waistGroup.rotation.y, -hipTwist * 0.7, blend);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, -hipTwist * 1.45, blend);

      // Progressive athletic forward lean across waist + upper chest
      const lean = (0.03 + runAmt * 0.19) * moveWeight;
      this.waistGroup.rotation.x = THREE.MathUtils.lerp(this.waistGroup.rotation.x, lean * 0.55, blend);
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, lean * 0.55, blend);

      // Smooth GTA turn-banking into corners!
      const bankTarget = -turnLean * (0.11 + runAmt * 0.15);
      this.bodyRoot.rotation.z = THREE.MathUtils.lerp(this.bodyRoot.rotation.z, bankTarget, 1 - Math.exp(-8 * dt));

      // Head stays level & looks naturally into the turn, compensating for chest twist & forward lean
      const totalChestTwist = this.waistGroup.rotation.y + this.torso.rotation.y;
      this.headGroup.rotation.y = THREE.MathUtils.lerp(
        this.headGroup.rotation.y,
        -totalChestTwist * 0.75 + turnLean * 0.32,
        1 - Math.exp(-10 * dt)
      );
      this.headGroup.rotation.x = THREE.MathUtils.lerp(this.headGroup.rotation.x, -lean * 0.72, blend);

      // Natural double-stride vertical center-of-mass bob + landing knee cushion
      const gaitBob = (poseL.bob + poseR.bob) * 0.85 * moveWeight;
      this.bodyRoot.position.y = 0.91 + gaitBob - this.landSquash;
    } else {
      // Natural Human Idle: subtle chest breathing, relaxed weight shift, natural posture (never T-pose!)
      this.idlePhase += dt * 1.75;
      const relax = 1 - Math.exp(-9 * dt);

      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -0.03, relax);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0.04, relax);
      this.leftLeg.rotation.z = THREE.MathUtils.lerp(this.leftLeg.rotation.z, -0.03, relax);
      this.rightLeg.rotation.z = THREE.MathUtils.lerp(this.rightLeg.rotation.z, 0.04, relax);
      this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, 0.05 + this.landSquash * 2, relax);
      this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0.02 + this.landSquash * 2, relax);
      this.leftAnkle.rotation.x = THREE.MathUtils.lerp(this.leftAnkle.rotation.x, 0, relax);
      this.rightAnkle.rotation.x = THREE.MathUtils.lerp(this.rightAnkle.rotation.x, 0, relax);

      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0.03 + Math.sin(this.idlePhase) * 0.015, relax);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.02 - Math.sin(this.idlePhase) * 0.015, relax);
      this.leftArm.rotation.z = THREE.MathUtils.lerp(this.leftArm.rotation.z, 0.055, relax);
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, -0.055, relax);
      this.leftArm.rotation.y = THREE.MathUtils.lerp(this.leftArm.rotation.y, 0.06, relax);
      this.rightArm.rotation.y = THREE.MathUtils.lerp(this.rightArm.rotation.y, -0.06, relax);
      this.leftElbow.rotation.x = THREE.MathUtils.lerp(this.leftElbow.rotation.x, -0.18, relax);
      this.rightElbow.rotation.x = THREE.MathUtils.lerp(this.rightElbow.rotation.x, -0.16, relax);
      this.leftClavicle.rotation.y = THREE.MathUtils.lerp(this.leftClavicle.rotation.y, 0, relax);
      this.rightClavicle.rotation.y = THREE.MathUtils.lerp(this.rightClavicle.rotation.y, 0, relax);

      this.pelvisGroup.rotation.y = THREE.MathUtils.lerp(this.pelvisGroup.rotation.y, 0.03, relax);
      this.pelvisGroup.rotation.z = THREE.MathUtils.lerp(this.pelvisGroup.rotation.z, Math.sin(this.idlePhase * 0.5) * 0.014, relax);
      this.waistGroup.rotation.y = THREE.MathUtils.lerp(this.waistGroup.rotation.y, 0, relax);
      this.waistGroup.rotation.x = THREE.MathUtils.lerp(this.waistGroup.rotation.x, 0.01, relax);
      this.torso.rotation.y = THREE.MathUtils.lerp(this.torso.rotation.y, -0.02, relax);
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, Math.sin(this.idlePhase) * 0.016, relax);
      this.bodyRoot.rotation.z = THREE.MathUtils.lerp(this.bodyRoot.rotation.z, 0, relax);

      this.headGroup.rotation.y = THREE.MathUtils.lerp(this.headGroup.rotation.y, Math.sin(this.idlePhase * 0.42) * 0.12, 1 - Math.exp(-4 * dt));
      this.headGroup.rotation.x = THREE.MathUtils.lerp(this.headGroup.rotation.x, 0, relax);
      this.bodyRoot.position.y = 0.91 + Math.sin(this.idlePhase) * 0.008 - this.landSquash;
    }
  }
}
