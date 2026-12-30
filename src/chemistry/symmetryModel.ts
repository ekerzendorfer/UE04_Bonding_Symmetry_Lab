/**
 * Pure TypeScript 3D molecular gallery & point-group symmetry engine for Tab 3 (#symmetry).
 * Contains 10 mathematically exact 3D molecules spanning L24 point groups,
 * strictly valid symmetry operations, live operation interpolation, and L24 flowchart trails.
 */

import {
  type Vec3,
  cameraLookingAlongAxis,
  dist3,
  invertThroughOrigin,
  lerp3,
  reflectAcrossPlane,
  rotateAroundAxis,
} from './geometry3d';

export type SymmetryMoleculeId =
  | 'H2O'
  | 'cis_C2H2Cl2'
  | 'trans_C2H2Cl2'
  | 'PF3'
  | 'BCl3'
  | 'C2H4'
  | 'XeF4'
  | 'CH4'
  | 'SF6'
  | 'CO2';

export interface Atom3D {
  id: string;
  element: 'H' | 'C' | 'O' | 'F' | 'P' | 'S' | 'Cl' | 'B' | 'Xe';
  label: string;
  pos: Vec3;
}

export interface Bond3D {
  from: string;
  to: string;
  order: 1 | 2;
}

export type SymmetryElementKind = 'axis' | 'plane' | 'inversion';

export interface SymmetryElementSpec {
  id: string;
  label: string;
  shortLabel: string;
  kind: SymmetryElementKind;
  /** Unit axis vector (for kind === 'axis') */
  axis?: Vec3;
  /** Rotation angle in degrees (for kind === 'axis', e.g., 180, 120, 90) */
  angleDeg?: number;
  /** Unit plane normal (for kind === 'plane') */
  normal?: Vec3;
  /** Visual plane half-size */
  planeSize?: number;
  /** Visual accent color token */
  color: 'indigo' | 'teal' | 'violet' | 'amber';
  description: string;
}

export interface FlowchartStep {
  question: string;
  answer: string;
}

export interface PrincipalAxisView {
  yaw: number;
  pitch: number;
  shortLabel: string;
  badgeLabel: string;
}

export interface SymmetryMoleculeSpec {
  id: SymmetryMoleculeId;
  formula: string;
  name: string;
  geometryName: string;
  pointGroup: string;
  principalAxisView: PrincipalAxisView;
  atoms: readonly Atom3D[];
  bonds: readonly Bond3D[];
  elements: readonly SymmetryElementSpec[];
  flowchart: readonly FlowchartStep[];
  dipoleAllowed: boolean;
  dipoleVerdict: string;
}

export const ELEMENT_VISUALS: Record<
  Atom3D['element'],
  { radius: number; fill: string; highlight: string; stroke: string; textColor: string }
> = {
  H: { radius: 13, fill: '#f8fafc', highlight: '#ffffff', stroke: '#475569', textColor: '#0f172a' },
  C: { radius: 18, fill: '#334155', highlight: '#64748b', stroke: '#0f172a', textColor: '#ffffff' },
  O: { radius: 18, fill: '#dc2626', highlight: '#f87171', stroke: '#991b1b', textColor: '#ffffff' },
  F: { radius: 16, fill: '#0d9488', highlight: '#5eead4', stroke: '#115e59', textColor: '#ffffff' },
  Cl: { radius: 20, fill: '#059669', highlight: '#6ee7b7', stroke: '#065f46', textColor: '#ffffff' },
  B: { radius: 18, fill: '#f59e0b', highlight: '#fde68a', stroke: '#92400e', textColor: '#0f172a' },
  P: { radius: 20, fill: '#ea580c', highlight: '#fdba74', stroke: '#9a3412', textColor: '#ffffff' },
  S: { radius: 21, fill: '#eab308', highlight: '#fef08a', stroke: '#854d0e', textColor: '#0f172a' },
  Xe: { radius: 22, fill: '#4f46e5', highlight: '#a5b4fc', stroke: '#312e81', textColor: '#ffffff' },
};

const DEG = Math.PI / 180;
const INV_SQRT2 = 1 / Math.SQRT2;
const INV_SQRT3 = 1 / Math.sqrt(3);

// Exact tetrahedral corner distance
const TET_A = 1.35 * INV_SQRT3;

// Water 104.5° geometry (principal C2 axis along +z)
const H2O_HALF = (104.5 / 2) * DEG;
const H2O_R = 1.25;
const H2O_OZ = 0.32;

// Trigonal radius helper
const trigPos = (r: number, deg: number, z: number): Vec3 => ({
  x: r * Math.cos(deg * DEG),
  y: r * Math.sin(deg * DEG),
  z,
});

export const SYMMETRY_MOLECULES: readonly SymmetryMoleculeSpec[] = [
  {
    id: 'H2O',
    formula: 'H₂O',
    name: 'Water',
    geometryName: 'Bent (104.5°)',
    pointGroup: 'C₂ᵥ',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₂',
      badgeLabel: 'Viewing along C₂ (z bisector)',
    },
    atoms: [
      { id: 'O', element: 'O', label: 'O', pos: { x: 0, y: 0, z: H2O_OZ } },
      {
        id: 'H1',
        element: 'H',
        label: 'H₁',
        pos: { x: -H2O_R * Math.sin(H2O_HALF), y: 0, z: H2O_OZ - H2O_R * Math.cos(H2O_HALF) },
      },
      {
        id: 'H2',
        element: 'H',
        label: 'H₂',
        pos: { x: H2O_R * Math.sin(H2O_HALF), y: 0, z: H2O_OZ - H2O_R * Math.cos(H2O_HALF) },
      },
    ],
    bonds: [
      { from: 'O', to: 'H1', order: 1 },
      { from: 'O', to: 'H2', order: 1 },
    ],
    elements: [
      {
        id: 'C2z',
        label: 'C₂ axis (z)',
        shortLabel: 'C₂ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 180,
        color: 'indigo',
        description: '180° rotation about z exchanges H₁ ↔ H₂ while keeping O fixed.',
      },
      {
        id: 'sv_xz',
        label: 'σ_v plane (molecular xz)',
        shortLabel: 'σ_v (molecular)',
        kind: 'plane',
        normal: { x: 0, y: 1, z: 0 },
        planeSize: 1.7,
        color: 'teal',
        description: 'Reflection through the molecular plane leaves O, H₁, and H₂ in place.',
      },
      {
        id: 'sv_yz',
        label: "σ_v' plane (bisecting yz)",
        shortLabel: "σ_v' (bisector)",
        kind: 'plane',
        normal: { x: 1, y: 0, z: 0 },
        planeSize: 1.7,
        color: 'violet',
        description: 'Reflection across the yz plane bisecting H–O–H exchanges H₁ ↔ H₂.',
      },
    ],
    flowchart: [
      { question: 'Linear or high-symmetry (Td, Oh, Ih)?', answer: 'No' },
      { question: 'Highest-order proper axis Cₙ?', answer: 'C₂ (n = 2)' },
      { question: 'n perpendicular C₂′ axes?', answer: 'No (C₂ family)' },
      { question: 'Horizontal mirror plane σ_h?', answer: 'No' },
      { question: '2 vertical mirror planes σ_v?', answer: 'Yes → C₂ᵥ' },
    ],
    dipoleAllowed: true,
    dipoleVerdict:
      'Symmetry allows a permanent dipole along the C₂ (z) axis (magnitude and sign are not fixed by symmetry alone).',
  },
  {
    id: 'cis_C2H2Cl2',
    formula: 'cis-1,2-C₂H₂Cl₂',
    name: 'cis-1,2-Dichloroethene',
    geometryName: 'Planar alkene (cis)',
    pointGroup: 'C₂ᵥ',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₂',
      badgeLabel: 'Viewing along C₂ (C=C bisector)',
    },
    atoms: [
      { id: 'C1', element: 'C', label: 'C₁', pos: { x: -0.67, y: 0, z: 0 } },
      { id: 'C2', element: 'C', label: 'C₂', pos: { x: 0.67, y: 0, z: 0 } },
      { id: 'Cl1', element: 'Cl', label: 'Cl₁', pos: { x: -1.42, y: 0, z: 1.08 } },
      { id: 'Cl2', element: 'Cl', label: 'Cl₂', pos: { x: 1.42, y: 0, z: 1.08 } },
      { id: 'H1', element: 'H', label: 'H₁', pos: { x: -1.32, y: 0, z: -0.88 } },
      { id: 'H2', element: 'H', label: 'H₂', pos: { x: 1.32, y: 0, z: -0.88 } },
    ],
    bonds: [
      { from: 'C1', to: 'C2', order: 2 },
      { from: 'C1', to: 'Cl1', order: 1 },
      { from: 'C2', to: 'Cl2', order: 1 },
      { from: 'C1', to: 'H1', order: 1 },
      { from: 'C2', to: 'H2', order: 1 },
    ],
    elements: [
      {
        id: 'C2z',
        label: 'C₂ axis (z)',
        shortLabel: 'C₂ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 180,
        color: 'indigo',
        description: '180° rotation about the in-plane bisector swaps Cl₁ ↔ Cl₂, H₁ ↔ H₂, and C₁ ↔ C₂.',
      },
      {
        id: 'sv_mol',
        label: 'σ_v plane (molecular xz)',
        shortLabel: 'σ_v (molecular)',
        kind: 'plane',
        normal: { x: 0, y: 1, z: 0 },
        planeSize: 1.9,
        color: 'teal',
        description: 'Molecular mirror plane leaves every atom fixed.',
      },
      {
        id: 'sv_bis',
        label: "σ_v' plane (bisecting yz)",
        shortLabel: "σ_v' (bisector)",
        kind: 'plane',
        normal: { x: 1, y: 0, z: 0 },
        planeSize: 1.8,
        color: 'violet',
        description: 'Mirror plane bisecting C=C exchanges left and right halves (Cl₁ ↔ Cl₂, H₁ ↔ H₂).',
      },
    ],
    flowchart: [
      { question: 'Linear or high-symmetry?', answer: 'No' },
      { question: 'Principal axis Cₙ?', answer: 'C₂ (bisecting C=C)' },
      { question: '2 perpendicular C₂′ axes?', answer: 'No' },
      { question: 'Horizontal mirror plane σ_h?', answer: 'No' },
      { question: '2 vertical mirror planes σ_v?', answer: 'Yes → C₂ᵥ' },
    ],
    dipoleAllowed: true,
    dipoleVerdict:
      'Symmetry allows a permanent dipole along the C₂ axis bisecting C=C (magnitude not fixed by symmetry).',
  },
  {
    id: 'trans_C2H2Cl2',
    formula: 'trans-1,2-C₂H₂Cl₂',
    name: 'trans-1,2-Dichloroethene',
    geometryName: 'Planar alkene (trans)',
    pointGroup: 'C₂ₕ',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₂',
      badgeLabel: 'Viewing along C₂ (perpendicular to plane)',
    },
    atoms: [
      { id: 'C1', element: 'C', label: 'C₁', pos: { x: -0.67, y: 0, z: 0 } },
      { id: 'C2', element: 'C', label: 'C₂', pos: { x: 0.67, y: 0, z: 0 } },
      { id: 'Cl1', element: 'Cl', label: 'Cl₁', pos: { x: -1.42, y: 1.08, z: 0 } },
      { id: 'Cl2', element: 'Cl', label: 'Cl₂', pos: { x: 1.42, y: -1.08, z: 0 } },
      { id: 'H1', element: 'H', label: 'H₁', pos: { x: -1.32, y: -0.88, z: 0 } },
      { id: 'H2', element: 'H', label: 'H₂', pos: { x: 1.32, y: 0.88, z: 0 } },
    ],
    bonds: [
      { from: 'C1', to: 'C2', order: 2 },
      { from: 'C1', to: 'Cl1', order: 1 },
      { from: 'C2', to: 'Cl2', order: 1 },
      { from: 'C1', to: 'H1', order: 1 },
      { from: 'C2', to: 'H2', order: 1 },
    ],
    elements: [
      {
        id: 'C2z',
        label: 'C₂ axis (z, perpendicular)',
        shortLabel: 'C₂ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 180,
        color: 'indigo',
        description: '180° rotation perpendicular to the plane exchanges Cl₁ ↔ Cl₂ and H₁ ↔ H₂.',
      },
      {
        id: 'sh_xy',
        label: 'σ_h plane (molecular xy)',
        shortLabel: 'σ_h plane',
        kind: 'plane',
        normal: { x: 0, y: 0, z: 1 },
        planeSize: 1.9,
        color: 'teal',
        description: 'Horizontal mirror plane perpendicular to C₂(z) contains all six atoms.',
      },
      {
        id: 'inv',
        label: 'Inversion center i',
        shortLabel: 'Inversion i',
        kind: 'inversion',
        color: 'amber',
        description: 'Inversion through the C=C midpoint maps (x, y, z) ↦ (−x, −y, −z), swapping Cl₁ ↔ Cl₂ and H₁ ↔ H₂.',
      },
    ],
    flowchart: [
      { question: 'Linear or high-symmetry?', answer: 'No' },
      { question: 'Principal axis Cₙ?', answer: 'C₂ (perpendicular to plane)' },
      { question: '2 perpendicular C₂′ axes?', answer: 'No' },
      { question: 'Horizontal mirror plane σ_h?', answer: 'Yes → C₂ₕ (implies i)' },
    ],
    dipoleAllowed: false,
    dipoleVerdict:
      'Symmetry forbids a permanent dipole (μ = 0): inversion center i reverses every nonzero vector.',
  },
  {
    id: 'PF3',
    formula: 'PF₃',
    name: 'Phosphorus trifluoride',
    geometryName: 'Trigonal pyramidal',
    pointGroup: 'C₃ᵥ',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₃',
      badgeLabel: 'Viewing along C₃ (principal axis)',
    },
    atoms: [
      { id: 'P', element: 'P', label: 'P', pos: { x: 0, y: 0, z: 0.48 } },
      { id: 'F1', element: 'F', label: 'F₁', pos: trigPos(1.32, 0, -0.32) },
      { id: 'F2', element: 'F', label: 'F₂', pos: trigPos(1.32, 120, -0.32) },
      { id: 'F3', element: 'F', label: 'F₃', pos: trigPos(1.32, 240, -0.32) },
    ],
    bonds: [
      { from: 'P', to: 'F1', order: 1 },
      { from: 'P', to: 'F2', order: 1 },
      { from: 'P', to: 'F3', order: 1 },
    ],
    elements: [
      {
        id: 'C3z',
        label: 'C₃ axis (z)',
        shortLabel: 'C₃ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 120,
        color: 'indigo',
        description: '120° rotation about z cycles F₁ → F₂ → F₃ → F₁.',
      },
      {
        id: 'sv1',
        label: 'σ_v plane (through P–F₁)',
        shortLabel: 'σ_v plane',
        kind: 'plane',
        normal: { x: 0, y: 1, z: 0 },
        planeSize: 1.75,
        color: 'violet',
        description: 'Vertical mirror plane contains P and F₁ and exchanges F₂ ↔ F₃.',
      },
    ],
    flowchart: [
      { question: 'Linear or high-symmetry?', answer: 'No' },
      { question: 'Principal axis Cₙ?', answer: 'C₃ (n = 3)' },
      { question: '3 perpendicular C₂′ axes?', answer: 'No (pyramidal)' },
      { question: 'Horizontal mirror plane σ_h?', answer: 'No' },
      { question: '3 vertical mirror planes σ_v?', answer: 'Yes → C₃ᵥ' },
    ],
    dipoleAllowed: true,
    dipoleVerdict:
      'Symmetry allows a permanent dipole along the C₃ (z) axis (magnitude not fixed by symmetry).',
  },
  {
    id: 'BCl3',
    formula: 'BCl₃',
    name: 'Boron trichloride',
    geometryName: 'Trigonal planar (120°)',
    pointGroup: 'D₃ₕ',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₃',
      badgeLabel: 'Viewing along C₃ (perpendicular to plane)',
    },
    atoms: [
      { id: 'B', element: 'B', label: 'B', pos: { x: 0, y: 0, z: 0 } },
      { id: 'Cl1', element: 'Cl', label: 'Cl₁', pos: trigPos(1.48, 0, 0) },
      { id: 'Cl2', element: 'Cl', label: 'Cl₂', pos: trigPos(1.48, 120, 0) },
      { id: 'Cl3', element: 'Cl', label: 'Cl₃', pos: trigPos(1.48, 240, 0) },
    ],
    bonds: [
      { from: 'B', to: 'Cl1', order: 1 },
      { from: 'B', to: 'Cl2', order: 1 },
      { from: 'B', to: 'Cl3', order: 1 },
    ],
    elements: [
      {
        id: 'C3z',
        label: 'C₃ axis (z)',
        shortLabel: 'C₃ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 120,
        color: 'indigo',
        description: '120° rotation about z cycles Cl₁ → Cl₂ → Cl₃.',
      },
      {
        id: 'C2p',
        label: "Perpendicular C₂' (along B–Cl₁)",
        shortLabel: "Perp. C₂'",
        kind: 'axis',
        axis: { x: 1, y: 0, z: 0 },
        angleDeg: 180,
        color: 'violet',
        description: '180° rotation along the B–Cl₁ bond exchanges Cl₂ ↔ Cl₃.',
      },
      {
        id: 'sh_xy',
        label: 'σ_h plane (molecular xy)',
        shortLabel: 'σ_h plane',
        kind: 'plane',
        normal: { x: 0, y: 0, z: 1 },
        planeSize: 1.9,
        color: 'teal',
        description: 'Horizontal molecular plane contains B and all three Cl atoms.',
      },
      {
        id: 'sv1',
        label: 'σ_v plane (through B–Cl₁)',
        shortLabel: 'σ_v plane',
        kind: 'plane',
        normal: { x: 0, y: 1, z: 0 },
        planeSize: 1.8,
        color: 'violet',
        description: 'Vertical mirror plane contains B–Cl₁ and reflects Cl₂ ↔ Cl₃.',
      },
    ],
    flowchart: [
      { question: 'Linear or high-symmetry?', answer: 'No' },
      { question: 'Principal axis Cₙ?', answer: 'C₃ (n = 3)' },
      { question: '3 perpendicular C₂′ axes?', answer: 'Yes (D family)' },
      { question: 'Horizontal mirror plane σ_h?', answer: 'Yes → D₃ₕ' },
    ],
    dipoleAllowed: false,
    dipoleVerdict:
      'Symmetry forbids a permanent dipole (μ = 0): C₃(z) eliminates xy components and σ_h(xy) / C₂′ eliminates z.',
  },
  {
    id: 'C2H4',
    formula: 'C₂H₄',
    name: 'Ethene',
    geometryName: 'Planar alkene',
    pointGroup: 'D₂ₕ',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₂',
      badgeLabel: 'Viewing along C₂ (perpendicular to plane)',
    },
    atoms: [
      { id: 'C1', element: 'C', label: 'C₁', pos: { x: -0.67, y: 0, z: 0 } },
      { id: 'C2', element: 'C', label: 'C₂', pos: { x: 0.67, y: 0, z: 0 } },
      { id: 'H1', element: 'H', label: 'H₁', pos: { x: -1.3, y: 0.92, z: 0 } },
      { id: 'H2', element: 'H', label: 'H₂', pos: { x: -1.3, y: -0.92, z: 0 } },
      { id: 'H3', element: 'H', label: 'H₃', pos: { x: 1.3, y: 0.92, z: 0 } },
      { id: 'H4', element: 'H', label: 'H₄', pos: { x: 1.3, y: -0.92, z: 0 } },
    ],
    bonds: [
      { from: 'C1', to: 'C2', order: 2 },
      { from: 'C1', to: 'H1', order: 1 },
      { from: 'C1', to: 'H2', order: 1 },
      { from: 'C2', to: 'H3', order: 1 },
      { from: 'C2', to: 'H4', order: 1 },
    ],
    elements: [
      {
        id: 'C2z',
        label: 'C₂ axis (z)',
        shortLabel: 'C₂ (z)',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 180,
        color: 'indigo',
        description: '180° rotation perpendicular to the plane swaps H₁ ↔ H₄ and H₂ ↔ H₃.',
      },
      {
        id: 'C2x',
        label: "Perpendicular C₂' (along C=C)",
        shortLabel: "Perp. C₂'",
        kind: 'axis',
        axis: { x: 1, y: 0, z: 0 },
        angleDeg: 180,
        color: 'violet',
        description: '180° rotation along the C=C bond exchanges H₁ ↔ H₂ and H₃ ↔ H₄.',
      },
      {
        id: 'sh_xy',
        label: 'σ_h plane (molecular xy)',
        shortLabel: 'σ_h plane',
        kind: 'plane',
        normal: { x: 0, y: 0, z: 1 },
        planeSize: 1.9,
        color: 'teal',
        description: 'Horizontal mirror plane contains all 6 atoms.',
      },
      {
        id: 'sv_yz',
        label: 'σ_v plane (bisecting yz)',
        shortLabel: 'σ_v plane',
        kind: 'plane',
        normal: { x: 1, y: 0, z: 0 },
        planeSize: 1.75,
        color: 'violet',
        description: 'Bisecting mirror plane exchanges C₁ ↔ C₂, H₁ ↔ H₃, and H₂ ↔ H₄.',
      },
      {
        id: 'inv',
        label: 'Inversion center i',
        shortLabel: 'Inversion i',
        kind: 'inversion',
        color: 'amber',
        description: 'Inversion through the C=C center swaps C₁ ↔ C₂, H₁ ↔ H₄, and H₂ ↔ H₃.',
      },
    ],
    flowchart: [
      { question: 'Linear or high-symmetry?', answer: 'No' },
      { question: 'Principal axis Cₙ?', answer: 'C₂ (three mutually perpendicular C₂ axes)' },
      { question: '2 perpendicular C₂′ axes?', answer: 'Yes (D₂ family)' },
      { question: 'Horizontal mirror plane σ_h?', answer: 'Yes → D₂ₕ' },
    ],
    dipoleAllowed: false,
    dipoleVerdict:
      'Symmetry forbids a permanent dipole (μ = 0): three perpendicular C₂ axes and inversion center i cancel every component.',
  },
  {
    id: 'XeF4',
    formula: 'XeF₄',
    name: 'Xenon tetrafluoride',
    geometryName: 'Square planar (90°)',
    pointGroup: 'D₄ₕ',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₄',
      badgeLabel: 'Viewing along C₄ (perpendicular to plane)',
    },
    atoms: [
      { id: 'Xe', element: 'Xe', label: 'Xe', pos: { x: 0, y: 0, z: 0 } },
      { id: 'F1', element: 'F', label: 'F₁', pos: { x: 1.48, y: 0, z: 0 } },
      { id: 'F2', element: 'F', label: 'F₂', pos: { x: 0, y: 1.48, z: 0 } },
      { id: 'F3', element: 'F', label: 'F₃', pos: { x: -1.48, y: 0, z: 0 } },
      { id: 'F4', element: 'F', label: 'F₄', pos: { x: 0, y: -1.48, z: 0 } },
    ],
    bonds: [
      { from: 'Xe', to: 'F1', order: 1 },
      { from: 'Xe', to: 'F2', order: 1 },
      { from: 'Xe', to: 'F3', order: 1 },
      { from: 'Xe', to: 'F4', order: 1 },
    ],
    elements: [
      {
        id: 'C4z',
        label: 'C₄ axis (z)',
        shortLabel: 'C₄ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 90,
        color: 'indigo',
        description: '90° rotation about z cycles F₁ → F₂ → F₃ → F₄.',
      },
      {
        id: 'C2x',
        label: "Perpendicular C₂' (along F₁–Xe–F₃)",
        shortLabel: "Perp. C₂'",
        kind: 'axis',
        axis: { x: 1, y: 0, z: 0 },
        angleDeg: 180,
        color: 'violet',
        description: '180° rotation through F₁–Xe–F₃ exchanges F₂ ↔ F₄.',
      },
      {
        id: 'sh_xy',
        label: 'σ_h plane (molecular xy)',
        shortLabel: 'σ_h plane',
        kind: 'plane',
        normal: { x: 0, y: 0, z: 1 },
        planeSize: 1.95,
        color: 'teal',
        description: 'Molecular plane contains Xe and all four F atoms.',
      },
      {
        id: 'sv_xz',
        label: 'σ_v plane (xz)',
        shortLabel: 'σ_v plane',
        kind: 'plane',
        normal: { x: 0, y: 1, z: 0 },
        planeSize: 1.85,
        color: 'violet',
        description: 'Vertical mirror plane contains F₁–Xe–F₃ and reflects F₂ ↔ F₄.',
      },
      {
        id: 'inv',
        label: 'Inversion center i',
        shortLabel: 'Inversion i',
        kind: 'inversion',
        color: 'amber',
        description: 'Inversion through Xe maps F₁ ↔ F₃ and F₂ ↔ F₄.',
      },
    ],
    flowchart: [
      { question: 'Linear or high-symmetry?', answer: 'No' },
      { question: 'Principal axis Cₙ?', answer: 'C₄ (n = 4)' },
      { question: '4 perpendicular C₂′ axes?', answer: 'Yes (D₄ family)' },
      { question: 'Horizontal mirror plane σ_h?', answer: 'Yes → D₄ₕ' },
    ],
    dipoleAllowed: false,
    dipoleVerdict:
      'Symmetry forbids a permanent dipole (μ = 0): inversion center i reverses every nonzero vector.',
  },
  {
    id: 'CH4',
    formula: 'CH₄',
    name: 'Methane',
    geometryName: 'Tetrahedral (109.5°)',
    pointGroup: 'T_d',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 1, y: 1, z: 1 }),
      shortLabel: 'Along C₃',
      badgeLabel: 'Viewing along C₃ (C–H₁ bond)',
    },
    atoms: [
      { id: 'C', element: 'C', label: 'C', pos: { x: 0, y: 0, z: 0 } },
      { id: 'H1', element: 'H', label: 'H₁', pos: { x: TET_A, y: TET_A, z: TET_A } },
      { id: 'H2', element: 'H', label: 'H₂', pos: { x: TET_A, y: -TET_A, z: -TET_A } },
      { id: 'H3', element: 'H', label: 'H₃', pos: { x: -TET_A, y: TET_A, z: -TET_A } },
      { id: 'H4', element: 'H', label: 'H₄', pos: { x: -TET_A, y: -TET_A, z: TET_A } },
    ],
    bonds: [
      { from: 'C', to: 'H1', order: 1 },
      { from: 'C', to: 'H2', order: 1 },
      { from: 'C', to: 'H3', order: 1 },
      { from: 'C', to: 'H4', order: 1 },
    ],
    elements: [
      {
        id: 'C3_111',
        label: 'C₃ axis (along C–H₁)',
        shortLabel: 'C₃ axis',
        kind: 'axis',
        axis: { x: INV_SQRT3, y: INV_SQRT3, z: INV_SQRT3 },
        angleDeg: 120,
        color: 'indigo',
        description: '120° rotation along the C–H₁ bond cycles H₂ → H₃ → H₄.',
      },
      {
        id: 'C2z',
        label: 'C₂ axis (z, bisecting H–C–H)',
        shortLabel: 'C₂ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 180,
        color: 'violet',
        description: '180° rotation about z swaps H₁ ↔ H₄ and H₂ ↔ H₃.',
      },
      {
        id: 'sd',
        label: 'σ_d plane (through H₁–C–H₄)',
        shortLabel: 'σ_d plane',
        kind: 'plane',
        normal: { x: INV_SQRT2, y: -INV_SQRT2, z: 0 },
        planeSize: 1.75,
        color: 'teal',
        description: 'Dihedral mirror plane contains C, H₁, and H₄ and exchanges H₂ ↔ H₃.',
      },
    ],
    flowchart: [
      { question: 'Linear?', answer: 'No' },
      { question: 'More than one Cₙ axis with n ≥ 3?', answer: 'Yes (four C₃ axes → cubic group)' },
      { question: 'Inversion center i present?', answer: 'No → T_d' },
    ],
    dipoleAllowed: false,
    dipoleVerdict:
      'Symmetry forbids a permanent dipole (μ = 0): four non-collinear C₃ axes leave no invariant direction (even without i).',
  },
  {
    id: 'SF6',
    formula: 'SF₆',
    name: 'Sulfur hexafluoride',
    geometryName: 'Octahedral (90°)',
    pointGroup: 'O_h',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C₄',
      badgeLabel: 'Viewing along C₄ (F₅–S–F₆ axis)',
    },
    atoms: [
      { id: 'S', element: 'S', label: 'S', pos: { x: 0, y: 0, z: 0 } },
      { id: 'F1', element: 'F', label: 'F₁', pos: { x: 1.45, y: 0, z: 0 } },
      { id: 'F2', element: 'F', label: 'F₂', pos: { x: -1.45, y: 0, z: 0 } },
      { id: 'F3', element: 'F', label: 'F₃', pos: { x: 0, y: 1.45, z: 0 } },
      { id: 'F4', element: 'F', label: 'F₄', pos: { x: 0, y: -1.45, z: 0 } },
      { id: 'F5', element: 'F', label: 'F₅', pos: { x: 0, y: 0, z: 1.45 } },
      { id: 'F6', element: 'F', label: 'F₆', pos: { x: 0, y: 0, z: -1.45 } },
    ],
    bonds: [
      { from: 'S', to: 'F1', order: 1 },
      { from: 'S', to: 'F2', order: 1 },
      { from: 'S', to: 'F3', order: 1 },
      { from: 'S', to: 'F4', order: 1 },
      { from: 'S', to: 'F5', order: 1 },
      { from: 'S', to: 'F6', order: 1 },
    ],
    elements: [
      {
        id: 'C4z',
        label: 'C₄ axis (along F₅–S–F₆)',
        shortLabel: 'C₄ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 90,
        color: 'indigo',
        description: '90° rotation about z cycles the four equatorial fluorines F₁ → F₃ → F₂ → F₄.',
      },
      {
        id: 'C3_111',
        label: 'C₃ axis (body diagonal)',
        shortLabel: 'C₃ axis',
        kind: 'axis',
        axis: { x: INV_SQRT3, y: INV_SQRT3, z: INV_SQRT3 },
        angleDeg: 120,
        color: 'violet',
        description: '120° rotation through opposite octahedral faces cycles (F₁ → F₃ → F₅) and (F₂ → F₄ → F₆).',
      },
      {
        id: 'sh_xy',
        label: 'σ_h plane (equatorial xy)',
        shortLabel: 'σ_h plane',
        kind: 'plane',
        normal: { x: 0, y: 0, z: 1 },
        planeSize: 1.9,
        color: 'teal',
        description: 'Equatorial mirror plane leaves F₁–F₄ fixed and exchanges axial F₅ ↔ F₆.',
      },
      {
        id: 'inv',
        label: 'Inversion center i',
        shortLabel: 'Inversion i',
        kind: 'inversion',
        color: 'amber',
        description: 'Inversion through S exchanges every trans pair: F₁ ↔ F₂, F₃ ↔ F₄, F₅ ↔ F₆.',
      },
    ],
    flowchart: [
      { question: 'Linear?', answer: 'No' },
      { question: 'More than one Cₙ axis with n ≥ 3?', answer: 'Yes (three C₄ & four C₃ axes)' },
      { question: 'Inversion center i present?', answer: 'Yes (no C₅) → O_h' },
    ],
    dipoleAllowed: false,
    dipoleVerdict:
      'Symmetry forbids a permanent dipole (μ = 0): octahedral O_h has inversion center i and three orthogonal C₄ axes.',
  },
  {
    id: 'CO2',
    formula: 'CO₂',
    name: 'Carbon dioxide',
    geometryName: 'Linear (180°)',
    pointGroup: 'D_∞h',
    principalAxisView: {
      ...cameraLookingAlongAxis({ x: 0, y: 0, z: 1 }),
      shortLabel: 'Along C_∞',
      badgeLabel: 'Viewing along C_∞ (O=C=O axis)',
    },
    atoms: [
      { id: 'C', element: 'C', label: 'C', pos: { x: 0, y: 0, z: 0 } },
      { id: 'O1', element: 'O', label: 'O₁', pos: { x: 0, y: 0, z: 1.42 } },
      { id: 'O2', element: 'O', label: 'O₂', pos: { x: 0, y: 0, z: -1.42 } },
    ],
    bonds: [
      { from: 'C', to: 'O1', order: 2 },
      { from: 'C', to: 'O2', order: 2 },
    ],
    elements: [
      {
        id: 'Cinf',
        label: 'C_∞ axis (molecular z)',
        shortLabel: 'C_∞ axis',
        kind: 'axis',
        axis: { x: 0, y: 0, z: 1 },
        angleDeg: 90,
        color: 'indigo',
        description: 'Rotation by any angle around the molecular axis leaves O₁–C–O₂ unchanged.',
      },
      {
        id: 'C2x',
        label: "Perpendicular C₂' (through C)",
        shortLabel: "Perp. C₂'",
        kind: 'axis',
        axis: { x: 1, y: 0, z: 0 },
        angleDeg: 180,
        color: 'violet',
        description: '180° rotation perpendicular to O=C=O exchanges O₁ ↔ O₂.',
      },
      {
        id: 'sh_xy',
        label: 'σ_h plane (through C)',
        shortLabel: 'σ_h plane',
        kind: 'plane',
        normal: { x: 0, y: 0, z: 1 },
        planeSize: 1.7,
        color: 'teal',
        description: 'Mirror plane perpendicular to the molecular axis swaps O₁ ↔ O₂.',
      },
      {
        id: 'inv',
        label: 'Inversion center i',
        shortLabel: 'Inversion i',
        kind: 'inversion',
        color: 'amber',
        description: 'Inversion through C maps O₁ ↔ O₂.',
      },
    ],
    flowchart: [
      { question: 'Linear molecule?', answer: 'Yes (C_∞ axis)' },
      { question: 'Inversion center i / σ_h present?', answer: 'Yes → D_∞h' },
    ],
    dipoleAllowed: false,
    dipoleVerdict:
      'Symmetry forbids a permanent dipole (μ = 0): inversion center i and σ_h reverse any vector along the molecular axis.',
  },
];

export const SYMMETRY_MOLECULE_MAP: Record<SymmetryMoleculeId, SymmetryMoleculeSpec> =
  Object.fromEntries(SYMMETRY_MOLECULES.map((m) => [m.id, m])) as Record<
    SymmetryMoleculeId,
    SymmetryMoleculeSpec
  >;

/**
 * Computes the animated position of point p at progress t in [0, 1]
 * under a valid symmetry element operation.
 */
export function applyElementAnimation(
  p: Vec3,
  element: SymmetryElementSpec,
  t: number
): Vec3 {
  const clamped = Math.min(1, Math.max(0, t));
  if (element.kind === 'axis' && element.axis) {
    const angleRad = ((element.angleDeg ?? 180) * clamped * Math.PI) / 180;
    return rotateAroundAxis(p, element.axis, angleRad);
  }
  if (element.kind === 'plane' && element.normal) {
    const target = reflectAcrossPlane(p, element.normal);
    return lerp3(p, target, clamped);
  }
  const target = invertThroughOrigin(p);
  return lerp3(p, target, clamped);
}

/**
 * Verifies that applying a symmetry element at t = 1 maps every atom onto an identical element atom.
 */
export function verifySymmetryElementPreservesMolecule(
  mol: SymmetryMoleculeSpec,
  element: SymmetryElementSpec
): boolean {
  return mol.atoms.every((atom) => {
    const mapped = applyElementAnimation(atom.pos, element, 1);
    return mol.atoms.some(
      (candidate) => candidate.element === atom.element && dist3(mapped, candidate.pos) < 1e-2
    );
  });
}
