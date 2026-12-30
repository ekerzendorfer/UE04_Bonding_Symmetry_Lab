/**
 * Pure TypeScript calculation engine for Tab 4 (#polarity):
 *  - Mode A (Bend & Add): AB2 (180°–90°) and AB3 (0°–35°) vector addition
 *  - Mode B (Substitution Series): C2H2Cl2 (cis/trans), BF_{3-k}Cl_k, tetrahedral CH_{4-k}Cl_k
 *  - Scientific Reality Data: NH3 vs NF3 and CO
 */

import { roundTo } from './formatting';
import type { Vec3 } from './geometry3d';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Ab2Result {
  angleDeg: number;
  bondDipole: number;
  /** Outer atom positions in normalized 2D coordinates (A at origin) */
  b1Pos: Vec2;
  b2Pos: Vec2;
  /** Individual bond dipole vectors (pointing from A toward outer B atoms) */
  mu1: Vec2;
  mu2: Vec2;
  muNet: Vec2;
  muNetMagnitude: number; // exact 2 * mu_bond * cos(theta / 2)
  isNonpolar: boolean;
}

export function computeAb2Polarity(angleDegInput: number, bondDipoleInput: number): Ab2Result {
  const angleDeg = Math.min(180, Math.max(90, angleDegInput));
  const bondDipole = Math.min(2.5, Math.max(0.5, bondDipoleInput));
  const halfRad = ((angleDeg / 2) * Math.PI) / 180;

  // Place A at origin, bisector along -y (pointing down) so at 180° B1=(-1,0), B2=(+1,0)
  const b1Unit: Vec2 = { x: -Math.sin(halfRad), y: -Math.cos(halfRad) };
  const b2Unit: Vec2 = { x: Math.sin(halfRad), y: -Math.cos(halfRad) };

  const mu1: Vec2 = { x: b1Unit.x * bondDipole, y: b1Unit.y * bondDipole };
  const mu2: Vec2 = { x: b2Unit.x * bondDipole, y: b2Unit.y * bondDipole };
  const muNet: Vec2 = { x: roundTo(mu1.x + mu2.x, 6), y: roundTo(mu1.y + mu2.y, 6) };
  const muNetMagnitude = roundTo(2 * bondDipole * Math.cos(halfRad), 6);

  return {
    angleDeg,
    bondDipole,
    b1Pos: b1Unit,
    b2Pos: b2Unit,
    mu1,
    mu2,
    muNet,
    muNetMagnitude,
    isNonpolar: muNetMagnitude < 1e-3,
  };
}

export interface Ab3Result {
  tiltDeg: number; // 0° planar -> 35° pyramidal
  bondDipole: number;
  /** Projected side-view 2D bond vectors & exact 3D net magnitude */
  inPlaneComponent: number;
  verticalComponentEach: number;
  muNetMagnitude: number; // exact 3 * mu_bond * sin(alpha)
  isNonpolar: boolean;
}

export function computeAb3Polarity(tiltDegInput: number, bondDipoleInput: number): Ab3Result {
  const tiltDeg = Math.min(35, Math.max(0, tiltDegInput));
  const bondDipole = Math.min(2.5, Math.max(0.5, bondDipoleInput));
  const rad = (tiltDeg * Math.PI) / 180;

  const inPlaneComponent = roundTo(bondDipole * Math.cos(rad), 6);
  const verticalComponentEach = roundTo(bondDipole * Math.sin(rad), 6);
  const muNetMagnitude = roundTo(3 * bondDipole * Math.sin(rad), 6);

  return {
    tiltDeg,
    bondDipole,
    inPlaneComponent,
    verticalComponentEach,
    muNetMagnitude,
    isNonpolar: muNetMagnitude < 1e-3,
  };
}

/* --- Mode B: Substitution Series --- */

export interface TrigonalSubResult {
  substituents: readonly ['F' | 'Cl', 'F' | 'Cl', 'F' | 'Cl'];
  formula: string;
  clCount: number;
  pointGroup: 'D₃ₕ' | 'C₂ᵥ';
  /** Idealized vector sum in units of |μ(B-F) - μ(B-Cl)| */
  netVector2D: Vec2;
  idealNetDeltaMu: number;
  isPolar: boolean;
}

const TRIG_ANGLES_DEG = [90, 210, 330] as const;

export function computeTrigonalSubstitution(
  subs: readonly ['F' | 'Cl', 'F' | 'Cl', 'F' | 'Cl']
): TrigonalSubResult {
  // Represent difference Δμ: F = +1 relative polarity above Cl = 0
  let sx = 0;
  let sy = 0;
  let clCount = 0;

  subs.forEach((el, idx) => {
    const rad = (TRIG_ANGLES_DEG[idx] * Math.PI) / 180;
    const weight = el === 'F' ? 1 : 0;
    if (el === 'Cl') clCount += 1;
    sx += weight * Math.cos(rad);
    sy += weight * Math.sin(rad);
  });

  const mag = roundTo(Math.hypot(sx, sy), 4);
  const formulas = ['BF₃', 'BF₂Cl', 'BFCl₂', 'BCl₃'] as const;

  return {
    substituents: subs,
    formula: formulas[clCount],
    clCount,
    pointGroup: clCount === 0 || clCount === 3 ? 'D₃ₕ' : 'C₂ᵥ',
    netVector2D: { x: roundTo(sx, 4), y: roundTo(sy, 4) },
    idealNetDeltaMu: mag,
    isPolar: mag > 1e-3,
  };
}

export interface MethaneSeriesEntry {
  clCount: 0 | 1 | 2 | 3 | 4;
  formula: string;
  name: string;
  pointGroup: string;
  substituents: readonly ['H' | 'Cl', 'H' | 'Cl', 'H' | 'Cl', 'H' | 'Cl'];
  idealDeltaMu: number;      // 0.00, 1.00, 1.15, 1.00, 0.00
  experimentalDebye: number; // 0.00, 1.87, 1.62, 1.04, 0.00
  experimentalLabel: string; // e.g. '1.62 ± 0.02 D'
  netVector3D: Vec3;
  bondVectors3D: readonly { id: string; element: 'H' | 'Cl'; dir: Vec3 }[];
}

const INV_SQRT3 = 1 / Math.sqrt(3);
const TET_UNIT_DIRS: readonly Vec3[] = [
  { x: INV_SQRT3, y: INV_SQRT3, z: INV_SQRT3 },
  { x: INV_SQRT3, y: -INV_SQRT3, z: -INV_SQRT3 },
  { x: -INV_SQRT3, y: INV_SQRT3, z: -INV_SQRT3 },
  { x: -INV_SQRT3, y: -INV_SQRT3, z: INV_SQRT3 },
];

const METHANE_META: Record<
  0 | 1 | 2 | 3 | 4,
  { formula: string; name: string; pointGroup: string; expD: number; expLabel: string }
> = {
  0: { formula: 'CH₄', name: 'Methane', pointGroup: 'T_d', expD: 0.0, expLabel: '0.00 D' },
  1: { formula: 'CH₃Cl', name: 'Chloromethane', pointGroup: 'C₃ᵥ', expD: 1.87, expLabel: '1.87 D' },
  2: {
    formula: 'CH₂Cl₂',
    name: 'Dichloromethane',
    pointGroup: 'C₂ᵥ',
    expD: 1.62,
    expLabel: '1.62 ± 0.02 D',
  },
  3: { formula: 'CHCl₃', name: 'Chloroform', pointGroup: 'C₃ᵥ', expD: 1.04, expLabel: '1.04 D' },
  4: {
    formula: 'CCl₄',
    name: 'Tetrachloromethane',
    pointGroup: 'T_d',
    expD: 0.0,
    expLabel: '0.00 D',
  },
};

export function computeMethaneSeriesStep(clCount: 0 | 1 | 2 | 3 | 4): MethaneSeriesEntry {
  const subs: ['H' | 'Cl', 'H' | 'Cl', 'H' | 'Cl', 'H' | 'Cl'] = [
    clCount >= 1 ? 'Cl' : 'H',
    clCount >= 2 ? 'Cl' : 'H',
    clCount >= 3 ? 'Cl' : 'H',
    clCount >= 4 ? 'Cl' : 'H',
  ];

  // Net vector in units of Δμ = μ(C-Cl) - μ(C-H) pointing toward Cl atoms
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const bondVectors3D = TET_UNIT_DIRS.map((dir, i) => {
    if (subs[i] === 'Cl') {
      nx += dir.x;
      ny += dir.y;
      nz += dir.z;
    }
    return {
      id: `${subs[i]}${i + 1}`,
      element: subs[i],
      dir,
    };
  });

  const idealDeltaMu = roundTo(Math.hypot(nx, ny, nz), 2);
  const meta = METHANE_META[clCount];

  return {
    clCount,
    formula: meta.formula,
    name: meta.name,
    pointGroup: meta.pointGroup,
    substituents: subs,
    idealDeltaMu,
    experimentalDebye: meta.expD,
    experimentalLabel: meta.expLabel,
    netVector3D: { x: roundTo(nx, 4), y: roundTo(ny, 4), z: roundTo(nz, 4) },
    bondVectors3D,
  };
}

export const METHANE_SERIES_ALL: readonly MethaneSeriesEntry[] = [
  computeMethaneSeriesStep(0),
  computeMethaneSeriesStep(1),
  computeMethaneSeriesStep(2),
  computeMethaneSeriesStep(3),
  computeMethaneSeriesStep(4),
];
