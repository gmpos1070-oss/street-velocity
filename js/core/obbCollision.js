// V12 Exact 2D Oriented Bounding Box (OBB) Collision Solver for Vehicles & On-Foot Human Character
// Prevents ANY car from passing through another car (traffic, parked, police, unoccupied player car)
// and prevents the human character from EVER walking inside or spawning inside any vehicle!
import { VEHICLES } from '../data/vehicles.js';

export function getVehicleHalfExtents(type) {
  if (type === 'airplane') return { hw: 1.55, hl: 4.85, height: 3.2 };
  if (type === 'helicopter') return { hw: 1.32, hl: 4.25, height: 3.3 };
  const spec = VEHICLES[type] || VEHICLES.car;
  const d = spec.dimensions || { width: 2.0, length: 4.4, height: 1.6 };
  return {
    hw: d.width * 0.48,
    hl: d.length * 0.48,
    height: d.height || 1.8,
  };
}

// Exact Circle (Human Character) vs Rotated Vehicle Rectangle (OBB) Push-Out Solver
export function resolveCircleVsOBB(px, pz, radius, bx, bz, bRotY, hw, hl) {
  const dx = px - bx;
  const dz = pz - bz;
  // Fast bounding-circle reject
  const maxR = radius + hw + hl;
  if (dx * dx + dz * dz > maxR * maxR) return null;

  const c = Math.cos(bRotY);
  const s = Math.sin(bRotY);
  // World -> Vehicle local space (+X = right, +Z = forward)
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;

  if (Math.abs(lx) >= hw + radius || Math.abs(lz) >= hl + radius) return null;

  const cx = Math.max(-hw, Math.min(hw, lx));
  const cz = Math.max(-hl, Math.min(hl, lz));
  const elx = lx - cx;
  const elz = lz - cz;
  const dSq = elx * elx + elz * elz;
  if (dSq >= radius * radius) return null;

  let nlx = 0;
  let nlz = 0;
  let overlap = 0;

  if (dSq > 0.00001) {
    const d = Math.sqrt(dSq);
    overlap = radius - d;
    nlx = elx / d;
    nlz = elz / d;
  } else {
    // Center is inside the OBB — push cleanly out the nearest side/bumper face!
    const dl = lx + hw;
    const dr = hw - lx;
    const db = lz + hl;
    const df = hl - lz;
    const m = Math.min(dl, dr, db, df);
    if (m === dl) { nlx = -1; overlap = dl + radius; }
    else if (m === dr) { nlx = 1; overlap = dr + radius; }
    else if (m === db) { nlz = -1; overlap = db + radius; }
    else { nlz = 1; overlap = df + radius; }
  }

  // Local normal -> World normal
  return {
    nx: nlx * c + nlz * s,
    nz: -nlx * s + nlz * c,
    overlap,
  };
}

// Exact 2D Separating Axis Theorem (SAT) Rotated Rectangle A vs Rotated Rectangle B Solver
// Returns Minimum Translation Vector { nx, nz, overlap } pointing from B toward A, or null if separated!
export function resolveOBBvsOBB(ax, az, aRotY, hwA, hlA, bx, bz, bRotY, hwB, hlB) {
  const dx = ax - bx;
  const dz = az - bz;
  const bound = hwA + hlA + hwB + hlB;
  if (dx * dx + dz * dz > bound * bound) return null;

  const ca = Math.cos(aRotY);
  const sa = Math.sin(aRotY);
  const cb = Math.cos(bRotY);
  const sb = Math.sin(bRotY);

  // Local orthonormal axes in world XZ: right = (cos, -sin), fwd = (sin, cos)
  const rAx = ca, rAz = -sa;
  const fAx = sa, fAz = ca;
  const rBx = cb, rBz = -sb;
  const fBx = sb, fBz = cb;

  const axes = [
    [rAx, rAz],
    [fAx, fAz],
    [rBx, rBz],
    [fBx, fBz],
  ];

  let minOverlap = Infinity;
  let bestNx = 0;
  let bestNz = 0;

  for (let i = 0; i < 4; i++) {
    const ux = axes[i][0];
    const uz = axes[i][1];

    const projDist = dx * ux + dz * uz;
    const extA = hwA * Math.abs(rAx * ux + rAz * uz) + hlA * Math.abs(fAx * ux + fAz * uz);
    const extB = hwB * Math.abs(rBx * ux + rBz * uz) + hlB * Math.abs(fBx * ux + fBz * uz);

    const overlap = extA + extB - Math.abs(projDist);
    if (overlap <= 0) return null; // Separated!

    if (overlap < minOverlap) {
      minOverlap = overlap;
      const sign = projDist >= 0 ? 1 : -1;
      bestNx = ux * sign;
      bestNz = uz * sign;
    }
  }

  return { nx: bestNx, nz: bestNz, overlap: minOverlap };
}
