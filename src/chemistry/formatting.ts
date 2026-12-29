/**
 * Shared typography, numeric formatting, navigation tabs, and cross-repo URLs
 * for UE 04 · Bonding & Symmetry Studio.
 */

export type StudioTabId = 'mo' | 'frost' | 'symmetry' | 'polarity' | 'spin';

export const STUDIO_TABS: ReadonlyArray<{
  id: StudioTabId;
  shortLabel: string;
  fullTitle: string;
  hash: `#${StudioTabId}`;
}> = [
  { id: 'mo', shortLabel: 'MO', fullTitle: 'MO Builder', hash: '#mo' },
  { id: 'frost', shortLabel: 'Frost', fullTitle: 'Frost Circle', hash: '#frost' },
  { id: 'symmetry', shortLabel: 'Symmetry', fullTitle: '3D Symmetry', hash: '#symmetry' },
  { id: 'polarity', shortLabel: 'Polarity', fullTitle: 'Polarity Studio', hash: '#polarity' },
  { id: 'spin', shortLabel: 'Spin', fullTitle: 'Spin Competition', hash: '#spin' },
];

export const COURSE_LINKS = {
  hub: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/index.html#ue04',
  sheet: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_bonding_symmetry.html',
  theory: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_theory.html',
  theoryMo: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_theory.html#mo',
  taskG1: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_bonding_symmetry.html#g1',
  taskG2: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_bonding_symmetry.html#g2',
  taskC1: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_bonding_symmetry.html#c1',
  taskR1: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_bonding_symmetry.html#r1',
  taskR2: 'https://ekerzendorfer.github.io/IMPC_PHCH_II_UE/unit04_bonding_symmetry.html#r2',
} as const;

export const MINUS = '\u2212'; // True Unicode minus sign (−)

export function roundTo(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatSigned(value: number, decimals = 2, showPlus = false): string {
  const cleaned = roundTo(value, decimals);
  if (cleaned === 0) {
    return (0).toFixed(decimals);
  }
  if (cleaned < 0) {
    return `${MINUS}${Math.abs(cleaned).toFixed(decimals)}`;
  }
  return showPlus ? `+${cleaned.toFixed(decimals)}` : cleaned.toFixed(decimals);
}
