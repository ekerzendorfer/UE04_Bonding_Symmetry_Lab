/**
 * Pure TypeScript calculation engine for Tab 5 (#spin):
 * Octahedral Spin-State Competition (d4, d5, d7) comparing LFSE / Δ_o vs pairing cost P.
 */

import { roundTo } from './formatting';
import type { OrbitalOccupancy } from './moModel';

export type SpinConfigId = 'd4' | 'd5' | 'd7';

export interface SpinStateDescriptor {
  label: 'High spin' | 'Low spin';
  shortLabel: 'HS' | 'LS';
  t2gCount: number;
  egCount: number;
  t2gBoxes: readonly [OrbitalOccupancy, OrbitalOccupancy, OrbitalOccupancy];
  egBoxes: readonly [OrbitalOccupancy, OrbitalOccupancy];
  pairs: number;
  unpaired: number;
}

export interface SpinConfigDefinition {
  id: SpinConfigId;
  electrons: number;
  displayLabel: string;
  sphericalReferencePairs: number;
  highSpin: SpinStateDescriptor;
  lowSpin: SpinStateDescriptor;
}

export const SPIN_CONFIGS: Record<SpinConfigId, SpinConfigDefinition> = {
  d4: {
    id: 'd4',
    electrons: 4,
    displayLabel: 'd⁴',
    sphericalReferencePairs: 0,
    highSpin: {
      label: 'High spin',
      shortLabel: 'HS',
      t2gCount: 3,
      egCount: 1,
      t2gBoxes: [1, 1, 1],
      egBoxes: [1, 0],
      pairs: 0,
      unpaired: 4,
    },
    lowSpin: {
      label: 'Low spin',
      shortLabel: 'LS',
      t2gCount: 4,
      egCount: 0,
      t2gBoxes: [2, 1, 1],
      egBoxes: [0, 0],
      pairs: 1,
      unpaired: 2,
    },
  },
  d5: {
    id: 'd5',
    electrons: 5,
    displayLabel: 'd⁵',
    sphericalReferencePairs: 0,
    highSpin: {
      label: 'High spin',
      shortLabel: 'HS',
      t2gCount: 3,
      egCount: 2,
      t2gBoxes: [1, 1, 1],
      egBoxes: [1, 1],
      pairs: 0,
      unpaired: 5,
    },
    lowSpin: {
      label: 'Low spin',
      shortLabel: 'LS',
      t2gCount: 5,
      egCount: 0,
      t2gBoxes: [2, 2, 1],
      egBoxes: [0, 0],
      pairs: 2,
      unpaired: 1,
    },
  },
  d7: {
    id: 'd7',
    electrons: 7,
    displayLabel: 'd⁷',
    sphericalReferencePairs: 2,
    highSpin: {
      label: 'High spin',
      shortLabel: 'HS',
      t2gCount: 5,
      egCount: 2,
      t2gBoxes: [2, 2, 1],
      egBoxes: [1, 1],
      pairs: 2,
      unpaired: 3,
    },
    lowSpin: {
      label: 'Low spin',
      shortLabel: 'LS',
      t2gCount: 6,
      egCount: 1,
      t2gBoxes: [2, 2, 2],
      egBoxes: [1, 0],
      pairs: 3,
      unpaired: 1,
    },
  },
};

export interface EvaluatedSpinState {
  descriptor: SpinStateDescriptor;
  lfseOverDelta: number;
  pairingOverP: number;
  extraPairsOverSpherical: number;
  energyOverP: number;
  magnetism: 'Paramagnetic' | 'Diamagnetic';
}

export interface SpinComparisonResult {
  config: SpinConfigDefinition;
  ratioDeltaOverP: number;
  highSpin: EvaluatedSpinState;
  lowSpin: EvaluatedSpinState;
  favored: 'high_spin' | 'low_spin' | 'degenerate';
  deltaEnergyLsMinusHs: number;
  crossoverRatio: number;
}

export function evaluateSpinState(
  descriptor: SpinStateDescriptor,
  ratioDeltaOverP: number,
  sphericalReferencePairs: number
): EvaluatedSpinState {
  const lfseOverDelta = roundTo(-0.4 * descriptor.t2gCount + 0.6 * descriptor.egCount, 4);
  const pairingOverP = descriptor.pairs;
  const extraPairsOverSpherical = descriptor.pairs - sphericalReferencePairs;
  const energyOverP = roundTo(lfseOverDelta * ratioDeltaOverP + pairingOverP, 4);
  const magnetism = descriptor.unpaired > 0 ? 'Paramagnetic' : 'Diamagnetic';

  return {
    descriptor,
    lfseOverDelta,
    pairingOverP,
    extraPairsOverSpherical,
    energyOverP,
    magnetism,
  };
}

export function compareSpinStates(
  configId: SpinConfigId,
  ratioDeltaOverP: number
): SpinComparisonResult {
  const config = SPIN_CONFIGS[configId];
  const clampedRatio = roundTo(Math.min(2.0, Math.max(0.25, ratioDeltaOverP)), 4);
  const highSpin = evaluateSpinState(
    config.highSpin,
    clampedRatio,
    config.sphericalReferencePairs
  );
  const lowSpin = evaluateSpinState(
    config.lowSpin,
    clampedRatio,
    config.sphericalReferencePairs
  );

  const diff = roundTo(lowSpin.energyOverP - highSpin.energyOverP, 4);
  const eps = 1e-6;
  let favored: SpinComparisonResult['favored'] = 'degenerate';
  if (diff < -eps) {
    favored = 'low_spin';
  } else if (diff > eps) {
    favored = 'high_spin';
  }

  const deltaLfse = roundTo(lowSpin.lfseOverDelta - highSpin.lfseOverDelta, 4);
  const deltaPairs = lowSpin.pairingOverP - highSpin.pairingOverP;
  const crossoverRatio = roundTo(-deltaPairs / deltaLfse, 4);

  return {
    config,
    ratioDeltaOverP: clampedRatio,
    highSpin,
    lowSpin,
    favored,
    deltaEnergyLsMinusHs: diff,
    crossoverRatio,
  };
}
