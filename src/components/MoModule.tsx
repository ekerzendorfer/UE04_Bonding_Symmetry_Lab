import { useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Magnet,
  CircleSlash,
  Info,
  Columns2,
  PencilLine,
  Eye,
} from 'lucide-react';
import { MINUS } from '../chemistry/formatting';
import {
  MO_SPECIES_LIST,
  MO_SPECIES_MAP,
  computeMoState,
  diagnoseBuildAttempt,
  getMoLevels,
  type BuildCheckResult,
  type ComputedMoState,
  type MoOrderingMode,
  type MoSpeciesId,
  type OrbitalOccupancy,
} from '../chemistry/moModel';
import { ChemText } from './ChemText';

const HOMONUCLEAR_SPECIES = MO_SPECIES_LIST.filter((s) => s.category === 'homonuclear');
const ION_SPECIES = MO_SPECIES_LIST.filter((s) => s.category === 'ion');
const HETERONUCLEAR_SPECIES = MO_SPECIES_LIST.filter((s) => s.category === 'heteronuclear');

function MoSvgLevelLabel({ id, origin }: { id: string; origin: '2s' | '2p' }) {
  switch (id) {
    case '1sg':
      return (
        <>
          1σ<tspan dy="3" fontSize="8">g</tspan>
          <tspan dy="-3"> ({origin})</tspan>
        </>
      );
    case '1su':
      return (
        <>
          1σ<tspan dy="3" fontSize="8">u</tspan>
          <tspan dy="-3">* ({origin})</tspan>
        </>
      );
    case '1pu':
      return (
        <>
          1π<tspan dy="3" fontSize="8">u</tspan>
          <tspan dy="-3"> ({origin})</tspan>
        </>
      );
    case '2sg':
      return (
        <>
          2σ<tspan dy="3" fontSize="8">g</tspan>
          <tspan dy="-3"> ({origin})</tspan>
        </>
      );
    case '1pg':
      return (
        <>
          1π<tspan dy="3" fontSize="8">g</tspan>
          <tspan dy="-3">* ({origin})</tspan>
        </>
      );
    case '2su':
      return (
        <>
          2σ<tspan dy="3" fontSize="8">u</tspan>
          <tspan dy="-3">* ({origin})</tspan>
        </>
      );
    case '1s':
      return <>1σ ({origin})</>;
    case '2s':
      return <>2σ* ({origin})</>;
    case '1p':
      return <>1π ({origin})</>;
    case '3s':
      return <>3σ ({origin})</>;
    case '2p':
      return <>2π* ({origin})</>;
    case '4s':
      return <>4σ* ({origin})</>;
    default:
      return <>{id}</>;
  }
}

function emptyBuildSlots(speciesId: MoSpeciesId, ordering: MoOrderingMode): OrbitalOccupancy[][] {
  const levels = getMoLevels(MO_SPECIES_MAP[speciesId], ordering);
  return levels.map((lvl) => Array.from({ length: lvl.degeneracy }, () => 0 as OrbitalOccupancy));
}

function MoDiagramCanvas({
  state,
  interactiveSlots,
  onCycleSlot,
  compact = false,
}: {
  state: ComputedMoState;
  interactiveSlots?: readonly (readonly OrbitalOccupancy[])[];
  onCycleSlot?: (levelIdx: number, slotIdx: number) => void;
  compact?: boolean;
}) {
  const isBuild = Boolean(interactiveSlots && onCycleSlot);
  const isHetero = state.species.category === 'heteronuclear';
  const skew = state.species.aoSkew;

  // Vertical y coordinates from bottom (index 0) to top (index 5)
  const yPositions = [292, 242, 184, 136, 82, 34];
  const width = isHetero ? 380 : 330;
  const height = 330;
  const moCenter = isHetero ? 190 : 128;

  const isPiBelow = state.ordering === 'pi_below_sigma';
  const swapTop = yPositions[3] - 21;
  const swapBottom = yPositions[2] + 21;

  const drawArrows = (cx: number, cy: number, occ: OrbitalOccupancy) => {
    if (occ === 0) return null;
    const xUp = occ === 2 ? cx - 6 : cx;
    return (
      <g pointerEvents="none">
        <g stroke="#0f172a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1={xUp} y1={cy + 9} x2={xUp} y2={cy - 9} />
          <polyline points={`${xUp - 3.5},${cy - 4.5} ${xUp},${cy - 9} ${xUp + 3.5},${cy - 4.5}`} />
        </g>
        {occ === 2 && (
          <g stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <line x1={cx + 6} y1={cy - 9} x2={cx + 6} y2={cy + 9} />
            <polyline points={`${cx + 2.5},${cy + 4.5} ${cx + 6},${cy + 9} ${cx + 9.5},${cy + 4.5}`} />
          </g>
        )}
      </g>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
      {/* Species Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <h3 className="text-lg font-semibold text-slate-900">{state.species.formula}</h3>
            <span className="text-xs text-slate-500">{state.species.name}</span>
          </div>
          <p className="text-xs font-mono text-slate-600 tabular-nums">
            {state.species.valenceElectrons} valence e⁻ (1s cores omitted)
          </p>
        </div>

        {!isBuild && (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border whitespace-nowrap ${
              state.magnetism === 'Paramagnetic'
                ? 'bg-violet-50 text-violet-900 border-violet-300'
                : 'bg-teal-50 text-teal-900 border-teal-200'
            }`}
          >
            {state.magnetism === 'Paramagnetic' ? (
              <Magnet className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
            ) : (
              <CircleSlash className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            )}
            <span>{state.magnetism}</span>
          </span>
        )}
      </div>

      {/* Interactive or Reference SVG */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`w-full ${compact ? 'max-w-[330px]' : 'max-w-[400px]'} mx-auto h-auto block select-none`}
        role="img"
        aria-label={`Valence MO diagram for ${state.species.formula} using ${
          isPiBelow ? 'pi below sigma' : 'sigma below pi'
        } 2p ordering`}
      >
        {/* Energy axis */}
        <g stroke="#94a3b8" strokeWidth="1.5" fill="none">
          <line x1="20" y1="308" x2="20" y2="18" />
          <polyline points="15,25 20,17 25,25" />
        </g>
        <text
          x="11"
          y="164"
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="#64748b"
          transform="rotate(-90 11 164)"
        >
          Energy (schematic)
        </text>

        {/* Skewed Atomic Orbital Wings for Heteronuclear CO / NO */}
        {isHetero && skew && (
          <g>
            {/* Left atom (less electronegative -> higher energy) */}
            <text x="58" y="320" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              {state.species.leftAtom} AOs
            </text>
            {/* Left 2s */}
            <line
              x1="40"
              y1={266 - skew.left2sShift}
              x2="76"
              y2={266 - skew.left2sShift}
              stroke="#64748b"
              strokeWidth="2"
            />
            <text
              x="58"
              y={266 - skew.left2sShift - 6}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              fill="#475569"
            >
              2s
            </text>
            {/* Left 2p */}
            <line
              x1="38"
              y1={116 - skew.left2pShift}
              x2="78"
              y2={116 - skew.left2pShift}
              stroke="#64748b"
              strokeWidth="2"
            />
            <text
              x="58"
              y={116 - skew.left2pShift - 6}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              fill="#475569"
            >
              2p
            </text>

            {/* Right atom (more electronegative -> lower energy) */}
            <text x="336" y="320" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f766e">
              {state.species.rightAtom} AOs (lower E)
            </text>
            {/* Right 2s */}
            <line
              x1="318"
              y1={266 - skew.right2sShift}
              x2="354"
              y2={266 - skew.right2sShift}
              stroke="#0f766e"
              strokeWidth="2"
            />
            <text
              x="336"
              y={266 - skew.right2sShift - 6}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              fill="#0f766e"
            >
              2s
            </text>
            {/* Right 2p */}
            <line
              x1="316"
              y1={116 - skew.right2pShift}
              x2="356"
              y2={116 - skew.right2pShift}
              stroke="#0f766e"
              strokeWidth="2"
            />
            <text
              x="336"
              y={116 - skew.right2pShift - 6}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              fill="#0f766e"
            >
              2p
            </text>

            {/* Dashed AO->MO correlation guides */}
            <g stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3">
              <line x1="76" y1={266 - skew.left2sShift} x2={moCenter - 30} y2={yPositions[0]} />
              <line x1="318" y1={266 - skew.right2sShift} x2={moCenter + 30} y2={yPositions[0]} />
              <line x1="78" y1={116 - skew.left2pShift} x2={moCenter - 46} y2={yPositions[2]} />
              <line x1="316" y1={116 - skew.right2pShift} x2={moCenter + 46} y2={yPositions[2]} />
            </g>
          </g>
        )}

        {/* Animated highlight bracket for the swapped bonding 2p block */}
        <g className="transition-all duration-200">
          <rect
            x={isHetero ? moCenter - 72 : 36}
            y={swapTop}
            width={isHetero ? 144 : 196}
            height={swapBottom - swapTop}
            rx="8"
            fill={isPiBelow ? '#f5f3ff' : '#f0fdfa'}
            stroke={isPiBelow ? '#a78bfa' : '#5eead4'}
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          {!isHetero && (
            <>
              <path
                d={`M 236 ${swapTop + 6} L 244 ${swapTop + 6} L 244 ${swapBottom - 6} L 236 ${swapBottom - 6}`}
                fill="none"
                stroke={isPiBelow ? '#7c3aed' : '#0d9488'}
                strokeWidth="1.6"
              />
              <text
                x="250"
                y={(swapTop + swapBottom) / 2 - 4}
                fontSize="9.5"
                fontWeight="700"
                fill={isPiBelow ? '#6d28d9' : '#0f766e'}
              >
                {isPiBelow ? 'Z ≤ 7 order' : 'Z ≥ 8 order'}
              </text>
              <text
                x="250"
                y={(swapTop + swapBottom) / 2 + 10}
                fontSize="9"
                fontWeight="600"
                fill={isPiBelow ? '#6d28d9' : '#0f766e'}
              >
                {isPiBelow ? (
                  <>
                    1π<tspan dy="2" fontSize="7">u</tspan>
                    <tspan dy="-2"> &lt; 2σ</tspan>
                    <tspan dy="2" fontSize="7">g</tspan>
                  </>
                ) : (
                  <>
                    2σ<tspan dy="2" fontSize="7">g</tspan>
                    <tspan dy="-2"> &lt; 1π</tspan>
                    <tspan dy="2" fontSize="7">u</tspan>
                  </>
                )}
              </text>
            </>
          )}
        </g>

        {/* MO Levels */}
        {state.levels.map((level, lvlIdx) => {
          const cy = yPositions[lvlIdx];
          const slotsToDraw = isBuild
            ? interactiveSlots![lvlIdx] ?? level.slots.map(() => 0 as OrbitalOccupancy)
            : level.slots;
          const lineStroke = level.type === 'bonding' ? '#0f172a' : '#64748b';
          const isDeg = level.degeneracy === 2;

          const slotCenters = isDeg
            ? [moCenter - 26, moCenter + 26]
            : [moCenter];

          return (
            <g key={level.id}>
              {slotCenters.map((scx, slotIdx) => {
                const occ = slotsToDraw[slotIdx] ?? 0;
                if (isBuild) {
                  return (
                    <g
                      key={slotIdx}
                      role="button"
                      tabIndex={0}
                      aria-label={`${level.label} box ${slotIdx + 1}: ${
                        occ === 0 ? 'empty' : occ === 1 ? '1 electron (spin up)' : '2 paired electrons'
                      }. Tap to cycle`}
                      onClick={() => onCycleSlot?.(lvlIdx, slotIdx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onCycleSlot?.(lvlIdx, slotIdx);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        x={scx - 21}
                        y={cy - 17}
                        width="42"
                        height="34"
                        rx="6"
                        fill={occ > 0 ? '#ffffff' : '#f8fafc'}
                        stroke={occ > 0 ? '#7c3aed' : '#94a3b8'}
                        strokeWidth={occ > 0 ? 1.8 : 1.3}
                      />
                      {drawArrows(scx, cy, occ)}
                    </g>
                  );
                }

                return (
                  <g key={slotIdx}>
                    <line
                      x1={scx - 20}
                      y1={cy}
                      x2={scx + 20}
                      y2={cy}
                      stroke={lineStroke}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    {drawArrows(scx, cy, occ)}
                  </g>
                );
              })}

              {/* Level label */}
              <text
                x={isHetero ? moCenter + 54 : 184}
                y={cy + 4}
                fontSize="10.5"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight={level.inSwapped2pBlock ? 600 : 500}
                fill={level.type === 'antibonding' ? '#475569' : '#0f172a'}
              >
                <MoSvgLevelLabel id={level.id} origin={level.origin} />
              </text>
            </g>
          );
        })}
      </svg>

      {isHetero && skew && (
        <p className="text-xs text-teal-900 bg-teal-50/80 border border-teal-200 rounded-lg px-3 py-2">
          {skew.note}
        </p>
      )}

      {/* Quantitative Readout (Explore mode) */}
      {!isBuild && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200/70 rounded-lg px-3 py-2 overflow-x-auto">
            <span className="text-slate-500 font-sans mr-1.5">Valence config:</span>
            <span className="font-semibold text-slate-900">
              <ChemText text={state.configurationString} />
            </span>
          </div>

          <dl className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200/70">
              <dt className="text-slate-500">
                N<sub>b</sub> / N<sub>a</sub>
              </dt>
              <dd className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
                {state.nBonding} / {state.nAntibonding}
              </dd>
            </div>
            <div className="bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200/70">
              <dt className="text-slate-500">Bond order b</dt>
              <dd className="font-mono font-semibold text-sm text-violet-800 tabular-nums mt-0.5">
                {state.bondOrder.toFixed(1)}
              </dd>
            </div>
            <div className="bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200/70">
              <dt className="text-slate-500">Unpaired e⁻</dt>
              <dd className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
                {state.unpaired}
              </dd>
            </div>
          </dl>

          {!state.isPhysicalOrdering && state.whatIfExplanation && (
            <div
              role="status"
              className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2.5 text-xs text-amber-950 leading-relaxed space-y-1"
            >
              <p className="font-semibold text-amber-900">
                What-if Ordering Active (Hypothetical)
              </p>
              <p>
                <ChemText text={state.whatIfExplanation} />
              </p>
            </div>
          )}

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2.5 text-xs text-slate-700 leading-relaxed space-y-1">
            <p className="font-semibold text-slate-900">Physical Ground-State Reference</p>
            <p>
              <ChemText text={state.species.note} />
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function MoModule() {
  const [speciesId, setSpeciesId] = useState<MoSpeciesId>('B2');
  const [compareSpeciesId, setCompareSpeciesId] = useState<MoSpeciesId>('F2');
  const [mode, setMode] = useState<'explore' | 'build'>('explore');
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [speciesTab, setSpeciesTab] = useState<'homonuclear' | 'ion' | 'heteronuclear'>('homonuclear');

  // null = Auto (physical) ordering for each species; explicit mode overrides the primary diagram
  const [orderingOverride, setOrderingOverride] = useState<MoOrderingMode | null>(null);

  // Build-It-Yourself interactive boxes
  const [buildSlots, setBuildSlots] = useState<OrbitalOccupancy[][]>(() =>
    emptyBuildSlots('B2', 'pi_below_sigma')
  );
  const [buildCheck, setBuildCheck] = useState<BuildCheckResult | null>(null);

  const activeSpecies = MO_SPECIES_MAP[speciesId];
  const activeOrdering: MoOrderingMode = orderingOverride ?? activeSpecies.physicalOrdering;
  const primaryState = computeMoState(speciesId, activeOrdering);
  const compareState = computeMoState(compareSpeciesId);

  const placedElectrons = buildSlots.reduce(
    (sum, lvl) => sum + lvl.reduce<number>((s, v) => s + v, 0),
    0
  );

  const handleSelectSpecies = (nextId: MoSpeciesId) => {
    setSpeciesId(nextId);
    setOrderingOverride(null);
    const nextOrdering = MO_SPECIES_MAP[nextId].physicalOrdering;
    setBuildSlots(emptyBuildSlots(nextId, nextOrdering));
    setBuildCheck(null);
  };

  const handleSetOrdering = (next: MoOrderingMode | null) => {
    setOrderingOverride(next);
    const resolved = next ?? activeSpecies.physicalOrdering;
    setBuildSlots(emptyBuildSlots(speciesId, resolved));
    setBuildCheck(null);
  };

  const handleTestSwapped = () => {
    const swapped: MoOrderingMode =
      activeOrdering === 'pi_below_sigma' ? 'sigma_below_pi' : 'pi_below_sigma';
    handleSetOrdering(swapped);
  };

  const handleCycleSlot = (lvlIdx: number, slotIdx: number) => {
    setBuildSlots((prev) =>
      prev.map((lvl, li) =>
        li !== lvlIdx
          ? lvl
          : lvl.map((occ, si) => (si !== slotIdx ? occ : (((occ + 1) % 3) as OrbitalOccupancy)))
      )
    );
    setBuildCheck(null);
  };

  const handleCheckBuild = () => {
    setBuildCheck(diagnoseBuildAttempt(speciesId, activeOrdering, buildSlots));
  };

  const handleResetBuild = () => {
    setBuildSlots(emptyBuildSlots(speciesId, activeOrdering));
    setBuildCheck(null);
  };

  const visibleSpecies =
    speciesTab === 'homonuclear'
      ? HOMONUCLEAR_SPECIES
      : speciesTab === 'ion'
      ? ION_SPECIES
      : HETERONUCLEAR_SPECIES;

  return (
    <div id="panel-mo" role="tabpanel" aria-labelledby="desktop-tab-mo" className="space-y-4">
      {/* Intro & Mode Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Module 1 · Period-2 Valence MOs</p>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
              MO Diagram Builder &amp; Period-2 Studio
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Inspect 2s–2p mixing across Period 2 diatomics, molecular ions, and CO/NO — or construct orbital fillings yourself.
            </p>
          </div>

          {/* Mode segmented switch */}
          <div
            role="group"
            aria-label="MO Studio mode"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start shrink-0"
          >
            <button
              type="button"
              aria-pressed={mode === 'explore'}
              onClick={() => setMode('explore')}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'explore'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-4 h-4 text-violet-700" aria-hidden="true" />
              <span>Explore &amp; Compare</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === 'build'}
              onClick={() => {
                setMode('build');
                setCompareEnabled(false);
              }}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'build'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PencilLine className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>Build It Yourself</span>
            </button>
          </div>
        </div>

        {/* Category filter + Species buttons */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Species family"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
            >
              {(
                [
                  { id: 'homonuclear', label: 'Period 2 (Li₂–Ne₂)' },
                  { id: 'ion', label: 'Ions (B₂⁺–O₂²⁻)' },
                  { id: 'heteronuclear', label: 'Heteronuclear (CO, NO)' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={speciesTab === cat.id}
                  onClick={() => {
                    setSpeciesTab(cat.id);
                    const first =
                      cat.id === 'homonuclear' ? 'B2' : cat.id === 'ion' ? 'O2+' : 'CO';
                    if (MO_SPECIES_MAP[speciesId].category !== cat.id) {
                      handleSelectSpecies(first);
                    }
                  }}
                  className={`min-h-[38px] px-3 py-1 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    speciesTab === cat.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {mode === 'explore' && (
              <button
                type="button"
                aria-pressed={compareEnabled}
                onClick={() => setCompareEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  compareEnabled
                    ? 'bg-violet-50 border-violet-500 text-violet-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Columns2 className="w-4 h-4" aria-hidden="true" />
                <span>Compare Side-by-Side</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Select molecule or ion">
            {visibleSpecies.map((sp) => {
              const active = sp.id === speciesId;
              return (
                <button
                  key={sp.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectSpecies(sp.id)}
                  className={`min-h-[44px] min-w-[56px] px-3.5 py-1.5 text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-700 text-white border-violet-700 shadow-xs'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {sp.formula}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Signature 2s–2p Mixing Switch */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                2s–2p Mixing Switch (Bonding 2p Level Ordering)
              </h3>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded border ${
                  primaryState.isPhysicalOrdering
                    ? 'bg-teal-50 text-teal-900 border-teal-200'
                    : 'bg-amber-50 text-amber-900 border-amber-200'
                }`}
              >
                {primaryState.isPhysicalOrdering ? 'Auto (physical)' : 'Swapped (what-if test)'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Flip the bonding 2p order on <strong>B₂</strong> or <strong>C₂</strong> to see magnetism change live!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTestSwapped}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-violet-900 bg-violet-50 hover:bg-violet-100 border border-violet-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              <span>Test swapped order</span>
            </button>
            {orderingOverride !== null && (
              <button
                type="button"
                onClick={() => handleSetOrdering(null)}
                className="min-h-[42px] px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Restore Auto (physical)
              </button>
            )}
          </div>
        </div>

        <div
          role="group"
          aria-label="Choose bonding 2p orbital ordering"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
        >
          <button
            type="button"
            aria-pressed={activeOrdering === 'pi_below_sigma'}
            onClick={() => handleSetOrdering('pi_below_sigma')}
            className={`min-h-[44px] px-3.5 py-2 text-left text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
              activeOrdering === 'pi_below_sigma'
                ? 'bg-violet-50 border-violet-600 text-violet-950 ring-1 ring-violet-600/20'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="font-semibold">Z ≤ 7 ordering:</span> π(2p) below σ(2p) — strong 2s–2p mixing
          </button>
          <button
            type="button"
            aria-pressed={activeOrdering === 'sigma_below_pi'}
            onClick={() => handleSetOrdering('sigma_below_pi')}
            className={`min-h-[44px] px-3.5 py-2 text-left text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
              activeOrdering === 'sigma_below_pi'
                ? 'bg-teal-50 border-teal-600 text-teal-950 ring-1 ring-teal-600/20'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="font-semibold">Z ≥ 8 ordering:</span> σ(2p) below π(2p) — weak 2s–2p mixing
          </button>
        </div>
      </section>

      {/* Main Diagram Area */}
      {mode === 'build' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <MoDiagramCanvas
              state={primaryState}
              interactiveSlots={buildSlots}
              onCycleSlot={handleCycleSlot}
            />
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                Build {activeSpecies.formula} Ground-State Filling
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                Tap any orbital box to cycle <span className="font-mono">empty → ↑ → ↑↓</span>. Follow Aufbau, Pauli exclusion, and Hund’s rule.
              </p>
            </div>

            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm">
              <span className="text-slate-600">Electrons placed</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  placedElectrons === activeSpecies.valenceElectrons
                    ? 'text-teal-800'
                    : placedElectrons > activeSpecies.valenceElectrons
                    ? 'text-rose-700'
                    : 'text-slate-900'
                }`}
              >
                {placedElectrons} / {activeSpecies.valenceElectrons}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCheckBuild}
                className="flex-1 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Check Filling
              </button>
              <button
                type="button"
                onClick={handleResetBuild}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            {buildCheck && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-3.5 text-xs sm:text-sm space-y-2 ${
                  buildCheck.isCorrect
                    ? 'bg-teal-50 border-teal-200 text-teal-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-2 font-semibold">
                  {buildCheck.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{buildCheck.summary}</span>
                </div>
                {buildCheck.issues.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1 text-slate-800">
                    {buildCheck.issues.map((issue, i) => (
                      <li key={i}>
                        <ChemText text={issue} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>
      ) : compareEnabled ? (
        <section className="space-y-3" aria-label="Side-by-side MO comparison">
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-700">
              Comparing <strong>{primaryState.species.formula}</strong> with:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="compare-species-select" className="sr-only">
                Select comparison species
              </label>
              <select
                id="compare-species-select"
                value={compareSpeciesId}
                onChange={(e) => setCompareSpeciesId(e.target.value as MoSpeciesId)}
                className="min-h-[40px] px-3 py-1.5 text-sm font-medium bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
              >
                {MO_SPECIES_LIST.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.formula} — {sp.name} ({sp.valenceElectrons} val. e⁻)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MoDiagramCanvas state={primaryState} compact />
            <MoDiagramCanvas state={compareState} compact />
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <MoDiagramCanvas state={primaryState} />
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Live Readout · {primaryState.species.formula}
            </h3>
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600">Bond order formula</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  ½ ({primaryState.nBonding} {MINUS} {primaryState.nAntibonding}) ={' '}
                  {primaryState.bondOrder.toFixed(1)}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600">Unpaired electrons</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {primaryState.unpaired} e⁻
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600">Magnetic response</dt>
                <dd className="font-semibold text-slate-900">{primaryState.magnetism}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600">2p ordering active</dt>
                <dd className="font-mono text-xs text-slate-800">
                  {activeOrdering === 'pi_below_sigma' ? 'π(2p) < σ(2p)' : 'σ(2p) < π(2p)'}
                </dd>
              </div>
            </dl>

            {!primaryState.isPhysicalOrdering && primaryState.whatIfExplanation && (
              <div
                role="status"
                className="rounded-lg bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950 leading-relaxed space-y-1"
              >
                <p className="font-semibold text-amber-900">
                  What-if Ordering Active (Hypothetical)
                </p>
                <p>
                  <ChemText text={primaryState.whatIfExplanation} />
                </p>
              </div>
            )}

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
              <p className="font-semibold text-slate-900 mb-1">
                Physical Ground-State Reference · Why 2s–2p mixing matters
              </p>
              <p>
                When the atomic 2s–2p gap is small (Li₂–N₂), σ(2s) and σ(2p) orbitals mix, pushing
                2σ<sub>g</sub>(2p) above 1π<sub>u</sub>(2p). In <strong>B₂</strong> (6 val. e⁻),
                that inversion makes real B₂ <strong>paramagnetic</strong> (2 unpaired e⁻); in this
                simplified qualitative MO model for <strong>C₂</strong> (8 val. e⁻), it gives a{' '}
                <strong>diamagnetic</strong> filling.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Model limits footer box */}
      <section className="bg-slate-100/70 border border-slate-200 rounded-xl p-4 flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
        <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="text-slate-900">Model limits:</strong> Schematic qualitative energy
          ordering (1s cores omitted); vertical spacing does not represent quantitative eV values or
          experimental bond dissociation energies.
        </p>
      </section>
    </div>
  );
}
