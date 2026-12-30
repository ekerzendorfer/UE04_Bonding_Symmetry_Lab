import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMoState, diagnoseBuildAttempt } from './moModel';
import { computeFrostCircle, formatFrostFormulaReadout } from './frostModel';
import { projectOrthographic } from './geometry3d';
import {
  SYMMETRY_MOLECULES,
  SYMMETRY_MOLECULE_MAP,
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
  assert.match(b2Swapped.whatIfExplanation ?? '', /0 unpaired.*diamagnetic.*Real experimental B₂ is paramagnetic/i);

  // Be2 & C2 simplified-model scope notes
  const be2 = computeMoState('Be2');
  assert.match(be2.species.note, /simplified single-configuration MO model/i);
  assert.match(be2.species.note, /Merritt et al\., Science 2009.*19460963/);

  // C2 physical vs swapped
  const c2 = computeMoState('C2');
  assert.equal(c2.bondOrder, 2.0);
  assert.equal(c2.unpaired, 0);
  assert.equal(c2.magnetism, 'Diamagnetic');
  assert.match(c2.species.note, /multireference/i);
  const c2Swapped = computeMoState('C2', 'sigma_below_pi');
  assert.equal(c2Swapped.unpaired, 2);
  assert.match(c2Swapped.whatIfExplanation ?? '', /2 unpaired.*paramagnetic/i);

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

  // Exact 3-decimal check for n=5 & n=7 + exact unrounded DEG expression
  const f5 = computeFrostCircle(5, 6);
  assert.equal(f5.ringFormula, 'C₅H₅⁻');
  assert.equal(f5.classification, 'aromatic');
  assert.equal(f5.totalPiEnergyB.toFixed(3), '-6.472');
  assert.equal(f5.vertices[1].heightB.toFixed(3), '-0.618');
  assert.equal(f5.vertices[2].heightB.toFixed(3), '1.618');
  assert.equal(
    formatFrostFormulaReadout(f5.vertices[1]),
    `m = 1 & 4: 2 × sin(1 × 360°/5 ${MINUS} 90°) = ${MINUS}0.618 B`
  );

  const f7 = computeFrostCircle(7, 6);
  assert.equal(f7.ringFormula, 'C₇H₇⁺');
  assert.equal(f7.vertices[1].heightB.toFixed(3), '-1.247');
  assert.equal(f7.vertices[2].heightB.toFixed(3), '0.445');
  assert.equal(f7.vertices[3].heightB.toFixed(3), '1.802');
  assert.equal(
    formatFrostFormulaReadout(f7.vertices[1]),
    `m = 1 & 6: 2 × sin(1 × 360°/7 ${MINUS} 90°) = ${MINUS}1.247 B`
  );

  // C8H8 real-chemistry tub conformation warning
  const f8 = computeFrostCircle(8, 8);
  assert.equal(f8.classification, 'antiaromatic_model');
  assert.match(f8.realChemistryWarning ?? '', /tub conformation/i);
});

test('3D Symmetry Gallery: all 10 molecules have strictly valid symmetry elements and accurate principal-axis cameras', () => {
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

  // Verify CH4 principalAxisView looks straight down C–H1 (C3) onto an equilateral triangle of H2, H3, H4
  const ch4 = SYMMETRY_MOLECULE_MAP.CH4;
  const cam = ch4.principalAxisView;
  const cProj = projectOrthographic(ch4.atoms[0].pos, cam, 0, 0, 100);
  const h1Proj = projectOrthographic(ch4.atoms[1].pos, cam, 0, 0, 100);
  assert.ok(Math.hypot(h1Proj.sx - cProj.sx, h1Proj.sy - cProj.sy) < 1e-4, 'H1 must project onto center C');
  assert.ok(h1Proj.depth > cProj.depth, 'H1 must be in front of C along C3');

  const otherHs = ch4.atoms.slice(2).map((a) => projectOrthographic(a.pos, cam, 0, 0, 100));
  const radii = otherHs.map((p) => Math.hypot(p.sx, p.sy));
  assert.ok(Math.abs(radii[0] - radii[1]) < 1e-3 && Math.abs(radii[1] - radii[2]) < 1e-3, 'H2-H4 equal radii');
  // Pairwise side lengths of H2, H3, H4 must form an equilateral triangle
  const d23 = Math.hypot(otherHs[0].sx - otherHs[1].sx, otherHs[0].sy - otherHs[1].sy);
  const d34 = Math.hypot(otherHs[1].sx - otherHs[2].sx, otherHs[1].sy - otherHs[2].sy);
  const d42 = Math.hypot(otherHs[2].sx - otherHs[0].sx, otherHs[2].sy - otherHs[0].sy);
  assert.ok(Math.abs(d23 - d34) < 1e-3 && Math.abs(d34 - d42) < 1e-3, 'H2-H4 must form an equilateral triangle');
});

test('Polarity Vector-Addition checkpoints: AB2, AB3, BF3-kClk, CH4-kClk', () => {
  assert.equal(computeAb2Polarity(180, 1.0).muNetMagnitude.toFixed(3), '0.000');
  assert.equal(computeAb2Polarity(120, 1.0).muNetMagnitude.toFixed(3), '1.000');
  assert.equal(computeAb2Polarity(104.5, 1.0).muNetMagnitude.toFixed(3), '1.224');
  assert.equal(computeAb2Polarity(90, 1.0).muNetMagnitude.toFixed(3), '1.414');
  assert.equal(computeAb2Polarity(90, 2.5).muNetMagnitude.toFixed(3), '3.536');

  assert.equal(computeAb3Polarity(0, 1.0).muNetMagnitude.toFixed(3), '0.000');
  assert.equal(computeAb3Polarity(22, 1.0).isNonpolar, false);
  assert.equal(computeAb3Polarity(35, 2.5).muNetMagnitude.toFixed(3), '4.302');

  assert.equal(computeTrigonalSubstitution(['F', 'F', 'F']).isPolar, false);
  assert.equal(computeTrigonalSubstitution(['F', 'F', 'Cl']).isPolar, true);
  assert.equal(computeTrigonalSubstitution(['Cl', 'Cl', 'Cl']).isPolar, false);

  // Tetrahedral methane series ideal vs experimental (NIST CCCBDB: CH2Cl2 = 1.62 ± 0.02 D)
  assert.deepEqual(
    METHANE_SERIES_ALL.map((e) => e.idealDeltaMu.toFixed(2)),
    ['0.00', '1.00', '1.15', '1.00', '0.00']
  );
  assert.deepEqual(
    METHANE_SERIES_ALL.map((e) => e.experimentalDebye.toFixed(2)),
    ['0.00', '1.87', '1.62', '1.04', '0.00']
  );
  assert.equal(METHANE_SERIES_ALL[2].experimentalLabel, '1.62 ± 0.02 D');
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
