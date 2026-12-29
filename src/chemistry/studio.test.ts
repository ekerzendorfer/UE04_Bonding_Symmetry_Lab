import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMoState, diagnoseBuildAttempt } from './moModel';
import { computeFrostCircle, formatFrostFormulaReadout } from './frostModel';
import {
  SYMMETRY_MOLECULES,
  verifySymmetryElementPreservesMolecule,
} from './symmetryModel';
import {
  computeAb2Polarity,
  computeAb3Polarity,
  computeTrigonalSubstitution,
  METHANE_SERIES_ALL,
} from './polarityModel';
import { compareSpinStates, SPIN_CONFIGS } from './spinModel';
import { MINUS, formatSigned } from './formatting';

test('MO Builder checkpoints: B2, C2, N2, N2+, O2, O2+, O2-, O2^2-, F2, Ne2, CO, NO', () => {
  // B2 physical (Z <= 7) vs swapped (Z >= 8)
  const b2 = computeMoState('B2');
  assert.equal(b2.bondOrder, 1.0);
  assert.equal(b2.unpaired, 2);
  assert.equal(b2.magnetism, 'Paramagnetic');

  const b2Swapped = computeMoState('B2', 'sigma_below_pi');
  assert.equal(b2Swapped.bondOrder, 1.0);
  assert.equal(b2Swapped.unpaired, 0);
  assert.equal(b2Swapped.magnetism, 'Diamagnetic');

  // C2 physical vs swapped
  const c2 = computeMoState('C2');
  assert.equal(c2.bondOrder, 2.0);
  assert.equal(c2.unpaired, 0);
  assert.equal(c2.magnetism, 'Diamagnetic');
  assert.equal(computeMoState('C2', 'sigma_below_pi').unpaired, 2);

  // N2 & N2+
  const n2 = computeMoState('N2');
  assert.equal(n2.bondOrder, 3.0);
  assert.equal(n2.unpaired, 0);
  const n2p = computeMoState('N2+');
  assert.equal(n2p.bondOrder, 2.5);
  assert.equal(n2p.unpaired, 1);

  // O2 family
  const o2 = computeMoState('O2');
  assert.equal(o2.bondOrder, 2.0);
  assert.equal(o2.unpaired, 2);
  assert.equal(computeMoState('O2+').bondOrder, 2.5);
  assert.equal(computeMoState('O2+').unpaired, 1);
  assert.equal(computeMoState('O2-').bondOrder, 1.5);
  assert.equal(computeMoState('O2-').unpaired, 1);
  assert.equal(computeMoState('O2^2-').bondOrder, 1.0);
  assert.equal(computeMoState('O2^2-').unpaired, 0);

  // F2 & Ne2
  assert.equal(computeMoState('F2').bondOrder, 1.0);
  assert.equal(computeMoState('F2').unpaired, 0);
  assert.equal(computeMoState('Ne2').bondOrder, 0.0);
  assert.equal(computeMoState('Ne2').unpaired, 0);

  // CO & NO heteronuclear
  const co = computeMoState('CO');
  assert.equal(co.bondOrder, 3.0);
  assert.equal(co.unpaired, 0);
  const no = computeMoState('NO');
  assert.equal(no.bondOrder, 2.5);
  assert.equal(no.unpaired, 1);

  // Build-It-Yourself Hund's rule diagnostic on B2
  const hundFail = diagnoseBuildAttempt('B2', 'pi_below_sigma', [
    [2],
    [2],
    [2, 0], // violates Hund's rule
    [0],
    [0, 0],
    [0],
  ]);
  assert.equal(hundFail.isCorrect, false);
  assert.equal(hundFail.hundOk, false);

  const b2Good = diagnoseBuildAttempt('B2', 'pi_below_sigma', [
    [2],
    [2],
    [1, 1],
    [0],
    [0, 0],
    [0],
  ]);
  assert.equal(b2Good.isCorrect, true);
});

test('Frost Circle checkpoints: exact heights h_m for n = 3..8 and classifications', () => {
  const getSortedHeights2 = (n: number) =>
    computeFrostCircle(n, n)
      .vertices.map((v) => Number(v.heightB.toFixed(2)))
      .sort((a, b) => a - b);

  assert.deepEqual(getSortedHeights2(3), [-2.0, 1.0, 1.0]);
  assert.deepEqual(getSortedHeights2(4), [-2.0, 0.0, 0.0, 2.0]);
  assert.deepEqual(getSortedHeights2(5), [-2.0, -0.62, -0.62, 1.62, 1.62]);
  assert.deepEqual(getSortedHeights2(6), [-2.0, -1.0, -1.0, 1.0, 1.0, 2.0]);
  assert.deepEqual(getSortedHeights2(7), [-2.0, -1.25, -1.25, 0.45, 0.45, 1.8, 1.8]);
  assert.deepEqual(getSortedHeights2(8), [-2.0, -1.41, -1.41, 0.0, 0.0, 1.41, 1.41, 2.0]);

  // Exact 3-decimal check for n=5 & n=7
  const f5 = computeFrostCircle(5, 6);
  assert.equal(f5.ringFormula, 'C₅H₅⁻');
  assert.equal(f5.classification, 'aromatic');
  assert.equal(f5.vertices[1].heightB.toFixed(3), '-0.618');
  assert.equal(f5.vertices[2].heightB.toFixed(3), '1.618');
  assert.match(formatFrostFormulaReadout(f5.vertices[1]), /72° − 90°.*−0\.618 B/);

  const f7 = computeFrostCircle(7, 6);
  assert.equal(f7.ringFormula, 'C₇H₇⁺');
  assert.equal(f7.vertices[1].heightB.toFixed(3), '-1.247');
  assert.equal(f7.vertices[2].heightB.toFixed(3), '0.445');
  assert.equal(f7.vertices[3].heightB.toFixed(3), '1.802');

  // C8H8 real-chemistry tub conformation warning
  const f8 = computeFrostCircle(8, 8);
  assert.equal(f8.classification, 'antiaromatic_model');
  assert.match(f8.realChemistryWarning ?? '', /tub conformation/i);
});

test('3D Symmetry Gallery: all 10 molecules have strictly valid symmetry elements', () => {
  assert.equal(SYMMETRY_MOLECULES.length, 10);
  for (const mol of SYMMETRY_MOLECULES) {
    assert.ok(mol.elements.length >= 2, `${mol.id} must have symmetry elements`);
    for (const el of mol.elements) {
      assert.equal(
        verifySymmetryElementPreservesMolecule(mol, el),
        true,
        `${mol.id} element ${el.id} failed geometry preservation!`
      );
    }
  }
});

test('Polarity Vector-Addition checkpoints: AB2, AB3, BF3-kClk, CH4-kClk', () => {
  assert.equal(computeAb2Polarity(180, 1.0).muNetMagnitude.toFixed(3), '0.000');
  assert.equal(computeAb2Polarity(120, 1.0).muNetMagnitude.toFixed(3), '1.000');
  assert.equal(computeAb2Polarity(104.5, 1.0).muNetMagnitude.toFixed(3), '1.224');
  assert.equal(computeAb2Polarity(90, 1.0).muNetMagnitude.toFixed(3), '1.414');

  assert.equal(computeAb3Polarity(0, 1.0).muNetMagnitude.toFixed(3), '0.000');
  assert.equal(computeAb3Polarity(22, 1.0).isNonpolar, false);

  assert.equal(computeTrigonalSubstitution(['F', 'F', 'F']).isPolar, false);
  assert.equal(computeTrigonalSubstitution(['F', 'F', 'Cl']).isPolar, true);
  assert.equal(computeTrigonalSubstitution(['Cl', 'Cl', 'Cl']).isPolar, false);

  // Tetrahedral methane series ideal vs experimental
  assert.deepEqual(
    METHANE_SERIES_ALL.map((e) => e.idealDeltaMu.toFixed(2)),
    ['0.00', '1.00', '1.15', '1.00', '0.00']
  );
  assert.deepEqual(
    METHANE_SERIES_ALL.map((e) => e.experimentalDebye.toFixed(2)),
    ['0.00', '1.87', '1.60', '1.04', '0.00']
  );
});

test('Spin-State Competition checkpoints: d4, d5, d7 at 0.50, 1.00, 1.50', () => {
  assert.equal(formatSigned(-0.6, 2), `${MINUS}0.60`);

  // Check LFSE, pairs, unpaired, and magnetism
  const d4_05 = compareSpinStates('d4', 0.5);
  assert.equal(d4_05.highSpin.energyOverP, -0.3);
  assert.equal(d4_05.lowSpin.energyOverP, 0.2);
  assert.equal(d4_05.favored, 'high_spin');

  const d5_05 = compareSpinStates('d5', 0.5);
  assert.equal(d5_05.highSpin.energyOverP, 0.0);
  assert.equal(d5_05.lowSpin.energyOverP, 1.0);
  assert.equal(d5_05.favored, 'high_spin');

  const d7_05 = compareSpinStates('d7', 0.5);
  assert.equal(d7_05.highSpin.energyOverP, 1.6);
  assert.equal(d7_05.lowSpin.energyOverP, 2.1);
  assert.equal(d7_05.favored, 'high_spin');

  // Crossover at 1.00
  assert.equal(compareSpinStates('d4', 1.0).favored, 'degenerate');
  assert.equal(compareSpinStates('d4', 1.0).highSpin.energyOverP, -0.6);
  assert.equal(compareSpinStates('d5', 1.0).favored, 'degenerate');
  assert.equal(compareSpinStates('d5', 1.0).highSpin.energyOverP, 0.0);
  assert.equal(compareSpinStates('d7', 1.0).favored, 'degenerate');
  assert.equal(compareSpinStates('d7', 1.0).highSpin.energyOverP, 1.2);

  // At 1.50
  assert.equal(compareSpinStates('d4', 1.5).highSpin.energyOverP, -0.9);
  assert.equal(compareSpinStates('d4', 1.5).lowSpin.energyOverP, -1.4);
  assert.equal(compareSpinStates('d5', 1.5).highSpin.energyOverP, 0.0);
  assert.equal(compareSpinStates('d5', 1.5).lowSpin.energyOverP, -1.0);
  assert.equal(compareSpinStates('d7', 1.5).highSpin.energyOverP, 0.8);
  assert.equal(compareSpinStates('d7', 1.5).lowSpin.energyOverP, 0.3);

  // All 6 states paramagnetic
  for (const id of Object.keys(SPIN_CONFIGS) as Array<keyof typeof SPIN_CONFIGS>) {
    const res = compareSpinStates(id, 1.0);
    assert.equal(res.highSpin.magnetism, 'Paramagnetic');
    assert.equal(res.lowSpin.magnetism, 'Paramagnetic');
  }
});
