/**
 * Pure TypeScript calculation engine for Tab 2 (#frost):
 * Universal Frost–Musulin Circle (n = 3..10, 0..2n pi electrons),
 * exact DEG formulas, Aufbau/Hund occupation, and structural reality checks.
 */

import { MINUS, formatSigned, roundTo } from './formatting';
import type { OrbitalOccupancy } from './moModel';

export interface FrostVertex {
  m: number;
  angleDeg: number;     // m * 360 / n - 90
  sinArgExpr: string;   // e.g. "72° − 90°"
  heightB: number;      // h_m = 2 * sin(angleDeg)
  partnerM: number | null; // mirror degenerate partner (n - m) when distinct
  svgX: number;         // normalized unit-circle coordinate cos(angle)
  svgY: number;         // normalized unit-circle coordinate sin(angle) (positive = up in energy!)
}

export interface FrostEnergyLevel {
  levelIndex: number;
  heightB: number;
  vertices: readonly FrostVertex[]; // 1 (non-degenerate) or 2 (degenerate pair)
  slots: OrbitalOccupancy[];
  electronsInLevel: number;
}

export type FrostClassification =
  | 'aromatic'
  | 'antiaromatic_model'
  | 'radical'
  | 'empty_or_full';

export interface FrostPreset {
  id: string;
  label: string;
  formula: string;
  n: number;
  piElectrons: number;
}

export const FROST_PRESETS: readonly FrostPreset[] = [
  { id: 'c3h3+', label: 'C₃H₃⁺ (n=3, 2e⁻)', formula: 'C₃H₃⁺', n: 3, piElectrons: 2 },
  { id: 'c4h4', label: 'C₄H₄ (n=4, 4e⁻)', formula: 'C₄H₄', n: 4, piElectrons: 4 },
  { id: 'c5h5-', label: 'C₅H₅⁻ (n=5, 6e⁻)', formula: 'C₅H₅⁻', n: 5, piElectrons: 6 },
  { id: 'c6h6', label: 'C₆H₆ (n=6, 6e⁻)', formula: 'C₆H₆', n: 6, piElectrons: 6 },
  { id: 'c7h7+', label: 'C₇H₇⁺ (n=7, 6e⁻)', formula: 'C₇H₇⁺', n: 7, piElectrons: 6 },
  { id: 'c8h8', label: 'C₈H₈ (n=8, 8e⁻)', formula: 'C₈H₈', n: 8, piElectrons: 8 },
];

export interface FrostCalculationResult {
  n: number;
  piElectrons: number;
  formalCharge: number;
  ringFormula: string;
  vertices: FrostVertex[];
  levels: FrostEnergyLevel[];
  unpaired: number;
  bondingElectrons: number;
  nonbondingElectrons: number;
  antibondingElectrons: number;
  totalPiEnergyB: number; // sum of n_i * h_i in units of B = |β|
  classification: FrostClassification;
  classificationLabel: string;
  realChemistryWarning: string | null;
}

function formatChargeSuperscript(charge: number): string {
  if (charge === 0) return '';
  if (charge === 1) return '⁺';
  if (charge === -1) return '⁻';
  const digits = String(Math.abs(charge))
    .split('')
    .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)] ?? d)
    .join('');
  return charge > 0 ? `${digits}⁺` : `${digits}⁻`;
}

function formatSubscriptNumber(n: number): string {
  return String(n)
    .split('')
    .map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)] ?? d)
    .join('');
}

export function computeFrostCircle(nInput: number, piElectronsInput: number): FrostCalculationResult {
  const n = Math.min(10, Math.max(3, Math.round(nInput)));
  const piElectrons = Math.min(2 * n, Math.max(0, Math.round(piElectronsInput)));

  // Neutral (CH)_n ring has n pi electrons. Fewer pi e- -> positive charge; more -> negative charge.
  const formalCharge = n - piElectrons;
  const subN = formatSubscriptNumber(n);
  const ringFormula = `C${subN}H${subN}${formatChargeSuperscript(formalCharge)}`;

  const vertices: FrostVertex[] = [];
  for (let m = 0; m < n; m += 1) {
    const rawStep = (m * 360) / n;
    const angleDeg = rawStep - 90;
    const angleRad = (angleDeg * Math.PI) / 180;
    const heightB = roundTo(2 * Math.sin(angleRad), 6);
    const partner = m === 0 || (n % 2 === 0 && m === n / 2) ? null : n - m;
    const stepStr = Number.isInteger(rawStep) ? `${rawStep}°` : `${roundTo(rawStep, 1)}°`;

    vertices.push({
      m,
      angleDeg: roundTo(angleDeg, 2),
      sinArgExpr: `${stepStr} ${MINUS} 90°`,
      heightB,
      partnerM: partner,
      svgX: roundTo(Math.cos(angleRad), 6),
      svgY: roundTo(Math.sin(angleRad), 6),
    });
  }

  // Group vertices by equal height (within 1e-4), sorted from lowest energy (-2 B) to highest
  const grouped: Array<{ heightB: number; vertices: FrostVertex[] }> = [];
  const sortedVerts = [...vertices].sort((a, b) => a.heightB - b.heightB || a.m - b.m);
  for (const v of sortedVerts) {
    const existing = grouped.find((g) => Math.abs(g.heightB - v.heightB) < 1e-4);
    if (existing) {
      existing.vertices.push(v);
    } else {
      grouped.push({ heightB: v.heightB, vertices: [v] });
    }
  }

  // Fill electrons by Aufbau + Hund's rule
  let remaining = piElectrons;
  let unpaired = 0;
  let bondingElectrons = 0;
  let nonbondingElectrons = 0;
  let antibondingElectrons = 0;
  let totalPiEnergyB = 0;

  const levels: FrostEnergyLevel[] = grouped.map((g, idx) => {
    const deg = g.vertices.length;
    const cap = deg * 2;
    const electronsInLevel = Math.min(remaining, cap);
    remaining -= electronsInLevel;

    const slots: OrbitalOccupancy[] = Array.from({ length: deg }, () => 0);
    let toPlace = electronsInLevel;
    for (let i = 0; i < deg && toPlace > 0; i += 1) {
      slots[i] = 1;
      toPlace -= 1;
    }
    for (let i = 0; i < deg && toPlace > 0; i += 1) {
      slots[i] = 2;
      toPlace -= 1;
    }

    for (const occ of slots) {
      if (occ === 1) unpaired += 1;
    }

    if (g.heightB < -1e-4) bondingElectrons += electronsInLevel;
    else if (g.heightB > 1e-4) antibondingElectrons += electronsInLevel;
    else nonbondingElectrons += electronsInLevel;

    totalPiEnergyB += electronsInLevel * g.heightB;

    return {
      levelIndex: idx,
      heightB: roundTo(g.heightB, 4),
      vertices: g.vertices,
      slots,
      electronsInLevel,
    };
  });

  // Classification under idealized planar, fully conjugated ring assumptions
  let classification: FrostClassification;
  let classificationLabel: string;
  if (piElectrons === 0 || piElectrons === 2 * n) {
    classification = 'empty_or_full';
    classificationLabel =
      piElectrons === 0
        ? 'Empty π manifold (0 π e⁻)'
        : 'Completely filled π manifold (all bonding + antibonding levels full)';
  } else if (piElectrons % 2 === 1) {
    classification = 'radical';
    classificationLabel = `Open-shell radical (${unpaired} unpaired e⁻)`;
  } else if (piElectrons % 4 === 2 && unpaired === 0) {
    classification = 'aromatic';
    classificationLabel = 'Aromatic (idealized planar conjugated model, 4k + 2)';
  } else if (piElectrons % 4 === 0) {
    classification = 'antiaromatic_model';
    classificationLabel =
      unpaired > 0
        ? `Antiaromatic diradical in idealized planar model (4k, ${unpaired} unpaired e⁻)`
        : 'Antiaromatic in idealized planar model (4k)';
  } else {
    classification = 'radical';
    classificationLabel = `Open-shell species (${unpaired} unpaired e⁻)`;
  }

  let realChemistryWarning: string | null = null;
  if (n === 8 && piElectrons === 8) {
    realChemistryWarning =
      'Real cyclooctatetraene (C₈H₈) avoids antiaromaticity by adopting a non-planar tub conformation → nonaromatic!';
  } else if (n === 4 && piElectrons === 4) {
    realChemistryWarning =
      'Real cyclobutadiene distorts from a square to a rectangular geometry (Jahn–Teller distortion) with localized alternating single and double bonds.';
  } else if (classification === 'antiaromatic_model') {
    realChemistryWarning =
      'Idealized planar 4k rings are electronically destabilized; real molecules typically distort out of planarity or localize bonds to escape antiaromaticity.';
  }

  return {
    n,
    piElectrons,
    formalCharge,
    ringFormula,
    vertices,
    levels,
    unpaired,
    bondingElectrons,
    nonbondingElectrons,
    antibondingElectrons,
    totalPiEnergyB: roundTo(totalPiEnergyB, 3),
    classification,
    classificationLabel,
    realChemistryWarning,
  };
}

export function formatFrostFormulaReadout(v: FrostVertex): string {
  const mLabel = v.partnerM !== null ? `m = ${Math.min(v.m, v.partnerM)} & ${Math.max(v.m, v.partnerM)}` : `m = ${v.m}`;
  return `${mLabel}: 2·sin(${v.sinArgExpr}) = ${formatSigned(v.heightB, 3, true)} B`;
}
