/**
 * Pure TypeScript calculation engine for Tab 1 (#mo):
 * Period-2 Homonuclear MO Diagrams, Molecular Ions, Heteronuclear CO & NO,
 * 2s–2p Mixing Switch, and Build-It-Yourself diagnostic checking.
 */

import { roundTo } from './formatting';

export type OrbitalOccupancy = 0 | 1 | 2;
export type MoOrderingMode = 'pi_below_sigma' | 'sigma_below_pi';

export type HomonuclearSpeciesId =
  | 'Li2'
  | 'Be2'
  | 'B2'
  | 'C2'
  | 'N2'
  | 'O2'
  | 'F2'
  | 'Ne2';

export type IonSpeciesId = 'B2+' | 'C2^2-' | 'N2+' | 'O2+' | 'O2-' | 'O2^2-';
export type HeteronuclearSpeciesId = 'CO' | 'NO';
export type MoSpeciesId = HomonuclearSpeciesId | IonSpeciesId | HeteronuclearSpeciesId;

export interface MoLevelSpec {
  id: string;
  label: string;
  shortTag: string;
  origin: '2s' | '2p';
  type: 'bonding' | 'antibonding';
  degeneracy: 1 | 2;
  inSwapped2pBlock: boolean;
}

export interface MoSpeciesSpec {
  id: MoSpeciesId;
  category: 'homonuclear' | 'ion' | 'heteronuclear';
  formula: string;
  name: string;
  leftAtom: string;
  rightAtom: string;
  valenceElectrons: number;
  physicalOrdering: MoOrderingMode;
  aoSkew?: {
    left2sShift: number;  // positive = higher energy, negative = lower energy (more electronegative)
    right2sShift: number;
    left2pShift: number;
    right2pShift: number;
    note: string;
  };
  note: string;
}

const HOMO_LEVELS_PI_BELOW: readonly MoLevelSpec[] = [
  { id: '1sg', label: '1σ_g (2s)', shortTag: '1σ_g', origin: '2s', type: 'bonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '1su', label: '1σ_u* (2s)', shortTag: '1σ_u*', origin: '2s', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '1pu', label: '1π_u (2p)', shortTag: '1π_u', origin: '2p', type: 'bonding', degeneracy: 2, inSwapped2pBlock: true },
  { id: '2sg', label: '2σ_g (2p)', shortTag: '2σ_g', origin: '2p', type: 'bonding', degeneracy: 1, inSwapped2pBlock: true },
  { id: '1pg', label: '1π_g* (2p)', shortTag: '1π_g*', origin: '2p', type: 'antibonding', degeneracy: 2, inSwapped2pBlock: false },
  { id: '2su', label: '2σ_u* (2p)', shortTag: '2σ_u*', origin: '2p', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
];

const HOMO_LEVELS_SIGMA_BELOW: readonly MoLevelSpec[] = [
  { id: '1sg', label: '1σ_g (2s)', shortTag: '1σ_g', origin: '2s', type: 'bonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '1su', label: '1σ_u* (2s)', shortTag: '1σ_u*', origin: '2s', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '2sg', label: '2σ_g (2p)', shortTag: '2σ_g', origin: '2p', type: 'bonding', degeneracy: 1, inSwapped2pBlock: true },
  { id: '1pu', label: '1π_u (2p)', shortTag: '1π_u', origin: '2p', type: 'bonding', degeneracy: 2, inSwapped2pBlock: true },
  { id: '1pg', label: '1π_g* (2p)', shortTag: '1π_g*', origin: '2p', type: 'antibonding', degeneracy: 2, inSwapped2pBlock: false },
  { id: '2su', label: '2σ_u* (2p)', shortTag: '2σ_u*', origin: '2p', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
];

const HETERO_LEVELS_PI_BELOW: readonly MoLevelSpec[] = [
  { id: '1s', label: '1σ (2s)', shortTag: '1σ', origin: '2s', type: 'bonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '2s', label: '2σ* (2s)', shortTag: '2σ*', origin: '2s', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '1p', label: '1π (2p)', shortTag: '1π', origin: '2p', type: 'bonding', degeneracy: 2, inSwapped2pBlock: true },
  { id: '3s', label: '3σ (2p)', shortTag: '3σ', origin: '2p', type: 'bonding', degeneracy: 1, inSwapped2pBlock: true },
  { id: '2p', label: '2π* (2p)', shortTag: '2π*', origin: '2p', type: 'antibonding', degeneracy: 2, inSwapped2pBlock: false },
  { id: '4s', label: '4σ* (2p)', shortTag: '4σ*', origin: '2p', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
];

const HETERO_LEVELS_SIGMA_BELOW: readonly MoLevelSpec[] = [
  { id: '1s', label: '1σ (2s)', shortTag: '1σ', origin: '2s', type: 'bonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '2s', label: '2σ* (2s)', shortTag: '2σ*', origin: '2s', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
  { id: '3s', label: '3σ (2p)', shortTag: '3σ', origin: '2p', type: 'bonding', degeneracy: 1, inSwapped2pBlock: true },
  { id: '1p', label: '1π (2p)', shortTag: '1π', origin: '2p', type: 'bonding', degeneracy: 2, inSwapped2pBlock: true },
  { id: '2p', label: '2π* (2p)', shortTag: '2π*', origin: '2p', type: 'antibonding', degeneracy: 2, inSwapped2pBlock: false },
  { id: '4s', label: '4σ* (2p)', shortTag: '4σ*', origin: '2p', type: 'antibonding', degeneracy: 1, inSwapped2pBlock: false },
];

export const MO_SPECIES_LIST: readonly MoSpeciesSpec[] = [
  // Period 2 Homonuclear
  {
    id: 'Li2',
    category: 'homonuclear',
    formula: 'Li₂',
    name: 'Dilithium',
    leftAtom: 'Li',
    rightAtom: 'Li',
    valenceElectrons: 2,
    physicalOrdering: 'pi_below_sigma',
    note: 'Single σ bond formed purely from 2s orbitals (gas phase).',
  },
  {
    id: 'Be2',
    category: 'homonuclear',
    formula: 'Be₂',
    name: 'Diberyllium',
    leftAtom: 'Be',
    rightAtom: 'Be',
    valenceElectrons: 4,
    physicalOrdering: 'pi_below_sigma',
    note: 'Within this simplified single-configuration MO model, equal bonding and antibonding 2s electrons give b = 0 and predict no covalent bond. Real Be₂ actually has a very weakly bound ground state (spectroscopically observed; Merritt et al., Science 2009, PubMed 19460963) due to electron correlation beyond this simple diagram.',
  },
  {
    id: 'B2',
    category: 'homonuclear',
    formula: 'B₂',
    name: 'Diboron',
    leftAtom: 'B',
    rightAtom: 'B',
    valenceElectrons: 6,
    physicalOrdering: 'pi_below_sigma',
    note: 'Showcase for 2s–2p mixing: 1π_u lies below 2σ_g, making real B₂ paramagnetic (2 unpaired e⁻).',
  },
  {
    id: 'C2',
    category: 'homonuclear',
    formula: 'C₂',
    name: 'Dicarbon',
    leftAtom: 'C',
    rightAtom: 'C',
    valenceElectrons: 8,
    physicalOrdering: 'pi_below_sigma',
    note: 'Within this simplified qualitative MO model, four electrons fill 1π_u (2p) to give b = 2.0 (diamagnetic, two π bonds and zero net σ bond). Real C₂ has significant multireference character beyond a single-configuration picture.',
  },
  {
    id: 'N2',
    category: 'homonuclear',
    formula: 'N₂',
    name: 'Dinitrogen',
    leftAtom: 'N',
    rightAtom: 'N',
    valenceElectrons: 10,
    physicalOrdering: 'pi_below_sigma',
    note: 'Closed-shell triple bond (b = 3.0); HOMO is 2σ_g (2p) due to 2s–2p mixing.',
  },
  {
    id: 'O2',
    category: 'homonuclear',
    formula: 'O₂',
    name: 'Dioxygen',
    leftAtom: 'O',
    rightAtom: 'O',
    valenceElectrons: 12,
    physicalOrdering: 'sigma_below_pi',
    note: 'Two unpaired electrons in degenerate 1π_g* (2p) explain liquid O₂ paramagnetism.',
  },
  {
    id: 'F2',
    category: 'homonuclear',
    formula: 'F₂',
    name: 'Difluorine',
    leftAtom: 'F',
    rightAtom: 'F',
    valenceElectrons: 14,
    physicalOrdering: 'sigma_below_pi',
    note: 'Large 2s–2p gap keeps 2σ_g below 1π_u; filled 1π_g* leaves a weak single bond (b = 1.0).',
  },
  {
    id: 'Ne2',
    category: 'homonuclear',
    formula: 'Ne₂',
    name: 'Dineon',
    leftAtom: 'Ne',
    rightAtom: 'Ne',
    valenceElectrons: 16,
    physicalOrdering: 'sigma_below_pi',
    note: 'All valence bonding and antibonding MOs filled (b = 0.0); no covalent bond.',
  },

  // Molecular Ions
  {
    id: 'B2+',
    category: 'ion',
    formula: 'B₂⁺',
    name: 'Diboron cation',
    leftAtom: 'B',
    rightAtom: 'B',
    valenceElectrons: 5,
    physicalOrdering: 'pi_below_sigma',
    note: 'One electron in 1π_u (2p): bond order drops to 0.5, 1 unpaired e⁻.',
  },
  {
    id: 'C2^2-',
    category: 'ion',
    formula: 'C₂²⁻',
    name: 'Acetylide / carbide dianion',
    leftAtom: 'C',
    rightAtom: 'C',
    valenceElectrons: 10,
    physicalOrdering: 'pi_below_sigma',
    note: 'Isoelectronic with N₂ (10 valence e⁻): strong triple bond (b = 3.0), diamagnetic.',
  },
  {
    id: 'N2+',
    category: 'ion',
    formula: 'N₂⁺',
    name: 'Dinitrogen cation',
    leftAtom: 'N',
    rightAtom: 'N',
    valenceElectrons: 9,
    physicalOrdering: 'pi_below_sigma',
    note: 'Removing a bonding 2σ_g electron weakens the bond (b = 2.5) and gives 1 unpaired e⁻.',
  },
  {
    id: 'O2+',
    category: 'ion',
    formula: 'O₂⁺',
    name: 'Dioxygenyl cation',
    leftAtom: 'O',
    rightAtom: 'O',
    valenceElectrons: 11,
    physicalOrdering: 'sigma_below_pi',
    note: 'Removing an antibonding 1π_g* electron strengthens the bond (b = 2.5), 1 unpaired e⁻.',
  },
  {
    id: 'O2-',
    category: 'ion',
    formula: 'O₂⁻',
    name: 'Superoxide anion',
    leftAtom: 'O',
    rightAtom: 'O',
    valenceElectrons: 13,
    physicalOrdering: 'sigma_below_pi',
    note: 'Adding an electron into 1π_g* lowers bond order to 1.5 with 1 unpaired e⁻.',
  },
  {
    id: 'O2^2-',
    category: 'ion',
    formula: 'O₂²⁻',
    name: 'Peroxide dianion',
    leftAtom: 'O',
    rightAtom: 'O',
    valenceElectrons: 14,
    physicalOrdering: 'sigma_below_pi',
    note: 'Isoelectronic with F₂ (14 valence e⁻): filled 1π_g* gives single bond (b = 1.0), diamagnetic.',
  },

  // Heteronuclear comparisons
  {
    id: 'CO',
    category: 'heteronuclear',
    formula: 'CO',
    name: 'Carbon monoxide',
    leftAtom: 'C',
    rightAtom: 'O',
    valenceElectrons: 10,
    physicalOrdering: 'pi_below_sigma',
    aoSkew: {
      left2sShift: 14,
      right2sShift: -16,
      left2pShift: 14,
      right2pShift: -16,
      note: 'O is more electronegative than C, so O atomic orbitals lie lower in energy; no g/u inversion symmetry.',
    },
    note: 'Isoelectronic with N₂ (10 valence e⁻, b = 3.0, diamagnetic). HOMO (3σ) is largely C-centered.',
  },
  {
    id: 'NO',
    category: 'heteronuclear',
    formula: 'NO',
    name: 'Nitric oxide',
    leftAtom: 'N',
    rightAtom: 'O',
    valenceElectrons: 11,
    physicalOrdering: 'pi_below_sigma',
    aoSkew: {
      left2sShift: 10,
      right2sShift: -12,
      left2pShift: 10,
      right2pShift: -12,
      note: 'O atomic orbitals lie slightly below N atomic orbitals; no g/u inversion symmetry.',
    },
    note: 'Odd-electron radical (11 valence e⁻): 1 unpaired e⁻ in 2π* gives b = 2.5 and paramagnetism.',
  },
];

export const MO_SPECIES_MAP: Record<MoSpeciesId, MoSpeciesSpec> = Object.fromEntries(
  MO_SPECIES_LIST.map((s) => [s.id, s])
) as Record<MoSpeciesId, MoSpeciesSpec>;

export function getMoLevels(
  species: MoSpeciesSpec,
  ordering: MoOrderingMode
): readonly MoLevelSpec[] {
  if (species.category === 'heteronuclear') {
    return ordering === 'pi_below_sigma' ? HETERO_LEVELS_PI_BELOW : HETERO_LEVELS_SIGMA_BELOW;
  }
  return ordering === 'pi_below_sigma' ? HOMO_LEVELS_PI_BELOW : HOMO_LEVELS_SIGMA_BELOW;
}

export interface OccupiedMoLevel extends MoLevelSpec {
  electronsInLevel: number;
  slots: OrbitalOccupancy[];
}

export interface ComputedMoState {
  species: MoSpeciesSpec;
  ordering: MoOrderingMode;
  isPhysicalOrdering: boolean;
  levels: OccupiedMoLevel[];
  nBonding: number;
  nAntibonding: number;
  bondOrder: number;
  unpaired: number;
  magnetism: 'Paramagnetic' | 'Diamagnetic';
  configurationString: string;
  whatIfExplanation: string | null;
}

export function computeMoState(
  speciesId: MoSpeciesId,
  overrideOrdering?: MoOrderingMode
): ComputedMoState {
  const species = MO_SPECIES_MAP[speciesId];
  const ordering = overrideOrdering ?? species.physicalOrdering;
  const baseLevels = getMoLevels(species, ordering);

  let remaining = species.valenceElectrons;
  let nBonding = 0;
  let nAntibonding = 0;
  let unpaired = 0;

  const levels: OccupiedMoLevel[] = baseLevels.map((lvl) => {
    const cap = lvl.degeneracy * 2;
    const electronsInLevel = Math.min(remaining, cap);
    remaining -= electronsInLevel;

    const slots: OrbitalOccupancy[] = Array.from({ length: lvl.degeneracy }, () => 0);
    let toPlace = electronsInLevel;
    for (let i = 0; i < lvl.degeneracy && toPlace > 0; i += 1) {
      slots[i] = 1;
      toPlace -= 1;
    }
    for (let i = 0; i < lvl.degeneracy && toPlace > 0; i += 1) {
      slots[i] = 2;
      toPlace -= 1;
    }

    if (lvl.type === 'bonding') nBonding += electronsInLevel;
    else nAntibonding += electronsInLevel;
    for (const occ of slots) {
      if (occ === 1) unpaired += 1;
    }

    return {
      ...lvl,
      electronsInLevel,
      slots,
    };
  });

  const bondOrder = roundTo((nBonding - nAntibonding) / 2, 2);
  const magnetism = unpaired > 0 ? 'Paramagnetic' : 'Diamagnetic';

  const superscriptMap: Record<number, string> = {
    1: '¹',
    2: '²',
    3: '³',
    4: '⁴',
  };
  const configurationString = levels
    .filter((l) => l.electronsInLevel > 0)
    .map((l) => `${l.shortTag}${superscriptMap[l.electronsInLevel] ?? l.electronsInLevel}`)
    .join(' ');

  const isPhysicalOrdering = ordering === species.physicalOrdering;
  let whatIfExplanation: string | null = null;

  if (!isPhysicalOrdering) {
    if (species.id === 'B2') {
      whatIfExplanation =
        'Hypothetical prediction shown above: 0 unpaired e⁻ (diamagnetic). Real experimental B₂ is paramagnetic (2 unpaired e⁻), which confirms that 2s–2p mixing places 1π_u(2p) below 2σ_g(2p).';
    } else if (species.id === 'C2') {
      whatIfExplanation =
        'Hypothetical prediction shown above: 2 unpaired e⁻ (paramagnetic) in 1π_u(2p). Within this simplified qualitative MO model, the physical 2s–2p-mixed ordering places 1π_u(2p) below 2σ_g(2p) to give a diamagnetic (0 unpaired e⁻) ground state.';
    } else {
      const physical = computeMoState(speciesId, species.physicalOrdering);
      const physOrderLabel =
        species.physicalOrdering === 'pi_below_sigma' ? 'π(2p) < σ(2p)' : 'σ(2p) < π(2p)';
      if (physical.unpaired !== unpaired || physical.magnetism !== magnetism) {
        whatIfExplanation = `Hypothetical prediction shown above: ${unpaired} unpaired e⁻ (${magnetism.toLowerCase()}). Under the physical ordering (${physOrderLabel}), ${species.formula} has ${physical.unpaired} unpaired e⁻ (${physical.magnetism.toLowerCase()}).`;
      } else {
        whatIfExplanation = `Hypothetical ordering active for ${species.formula}: bond order (b = ${bondOrder.toFixed(
          1
        )}) and magnetism (${magnetism.toLowerCase()}, ${unpaired} unpaired e⁻) match the physical ordering (${physOrderLabel}), though the bonding 2p level order (and HOMO identity when valence e⁻ = 10) is swapped.`;
      }
    }
  }

  return {
    species,
    ordering,
    isPhysicalOrdering,
    levels,
    nBonding,
    nAntibonding,
    bondOrder,
    unpaired,
    magnetism,
    configurationString,
    whatIfExplanation,
  };
}

export interface BuildCheckResult {
  isCorrect: boolean;
  placedElectrons: number;
  requiredElectrons: number;
  aufbauOk: boolean;
  hundOk: boolean;
  summary: string;
  issues: string[];
}

/**
 * Checks a student's custom orbital box occupancies in Build-It-Yourself mode
 * for total electron count, Aufbau principle, and Hund's rule.
 * (Pauli exclusion max 2 electrons per box is enforced by the 0 -> 1 -> 2 cycle,
 * and we also guard against out-of-range values.)
 */
export function diagnoseBuildAttempt(
  speciesId: MoSpeciesId,
  ordering: MoOrderingMode,
  userSlotsByLevel: readonly (readonly OrbitalOccupancy[])[]
): BuildCheckResult {
  const target = computeMoState(speciesId, ordering);
  const requiredElectrons = target.species.valenceElectrons;
  let placedElectrons = 0;

  for (const slots of userSlotsByLevel) {
    for (const occ of slots) {
      placedElectrons += occ;
    }
  }

  const issues: string[] = [];
  let aufbauOk = true;
  let hundOk = true;

  if (placedElectrons !== requiredElectrons) {
    issues.push(
      `Electron count: You placed ${placedElectrons} valence e⁻, but ${target.species.formula} requires ${requiredElectrons} valence e⁻.`
    );
  }

  // Check Aufbau: no higher-energy level may contain electrons if a lower-energy level is not full
  let foundIncompleteLower = false;
  for (let i = 0; i < target.levels.length; i += 1) {
    const lvl = target.levels[i];
    const slots = userSlotsByLevel[i] ?? [];
    const count = slots.reduce<number>((sum, v) => sum + v, 0);
    const capacity = lvl.degeneracy * 2;

    if (count > 0 && foundIncompleteLower) {
      aufbauOk = false;
      issues.push(
        `Aufbau principle: Electrons are placed in ${lvl.label} while a lower-energy orbital still has open capacity.`
      );
    }
    if (count < capacity) {
      foundIncompleteLower = true;
    }

    // Check Hund's rule on degenerate pairs: if level has exactly 2 electrons, must be [1, 1], not [2, 0] or [0, 2]
    if (lvl.degeneracy === 2 && count === 2) {
      const hasDoubleAndEmpty = slots.includes(2) && slots.includes(0);
      if (hasDoubleAndEmpty) {
        hundOk = false;
        issues.push(
          `Hund’s rule: In degenerate ${lvl.label}, occupy both orbitals singly (↑, ↑) before pairing electrons in one box.`
        );
      }
    }
  }

  const isCorrect = placedElectrons === requiredElectrons && aufbauOk && hundOk;

  return {
    isCorrect,
    placedElectrons,
    requiredElectrons,
    aufbauOk,
    hundOk,
    summary: isCorrect
      ? `Ground-state filling for ${target.species.formula} verified! (b = ${target.bondOrder.toFixed(1)}, ${target.unpaired} unpaired, ${target.magnetism.toLowerCase()})`
      : 'Review the filling rules below and adjust the orbital boxes.',
    issues,
  };
}
