import { useState } from 'react';
import { Check, Equal, Scale, Magnet, Info } from 'lucide-react';
import { MINUS, formatSigned } from '../chemistry/formatting';
import type { OrbitalOccupancy } from '../chemistry/moModel';
import {
  SPIN_CONFIGS,
  compareSpinStates,
  type EvaluatedSpinState,
  type SpinConfigId,
} from '../chemistry/spinModel';

const CONFIG_IDS: SpinConfigId[] = ['d4', 'd5', 'd7'];
const QUICK_RATIOS = [0.5, 1.0, 1.5] as const;

function SpinArrowBox({ occupancy, label }: { occupancy: OrbitalOccupancy; label: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      className="w-11 h-11 shrink-0"
      role="img"
      aria-label={`${label}: ${
        occupancy === 0
          ? 'empty'
          : occupancy === 1
          ? 'one spin-up electron'
          : 'paired spin-up and spin-down electrons'
      }`}
    >
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="6"
        fill={occupancy > 0 ? '#f8fafc' : '#ffffff'}
        stroke="#94a3b8"
        strokeWidth="1.5"
      />
      {occupancy >= 1 && (
        <g stroke="#0f172a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1={occupancy === 2 ? 16 : 22} y1="33" x2={occupancy === 2 ? 16 : 22} y2="11" />
          <polyline points={occupancy === 2 ? '12,16 16,11 20,16' : '18,16 22,11 26,16'} />
        </g>
      )}
      {occupancy === 2 && (
        <g stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1="28" y1="11" x2="28" y2="33" />
          <polyline points="24,28 28,33 32,28" />
        </g>
      )}
    </svg>
  );
}

function SpinStateCard({
  state,
  isFavored,
  isDegenerate,
  accent,
  showSphericalNote,
}: {
  state: EvaluatedSpinState;
  isFavored: boolean;
  isDegenerate: boolean;
  accent: 'teal' | 'violet';
  showSphericalNote: boolean;
}) {
  const borderClass = isFavored
    ? accent === 'teal'
      ? 'border-teal-500 ring-1 ring-teal-500/30'
      : 'border-violet-600 ring-1 ring-violet-600/30'
    : 'border-slate-200';

  const headerTagClass = isFavored
    ? accent === 'teal'
      ? 'bg-teal-50 text-teal-900 border-teal-200'
      : 'bg-violet-50 text-violet-900 border-violet-200'
    : 'bg-slate-50 text-slate-600 border-slate-200';

  return (
    <div className={`bg-white rounded-xl border p-4 flex flex-col gap-4 ${borderClass}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-base font-semibold text-slate-900">
            {state.descriptor.label} ({state.descriptor.shortLabel})
          </h4>
          <p className="text-xs font-mono text-slate-600 tabular-nums">
            t<sub>2g</sub>
            <sup>{state.descriptor.t2gCount}</sup> e<sub>g</sub>
            <sup>{state.descriptor.egCount}</sup>
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap ${headerTagClass}`}
        >
          {isDegenerate ? (
            <>
              <Equal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Equal E</span>
            </>
          ) : isFavored ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Lower E<sub>model</sub>
              </span>
            </>
          ) : (
            <span>
              Higher E<sub>model</sub>
            </span>
          )}
        </span>
      </div>

      {/* Orbital box diagram */}
      <div className="bg-slate-50/80 border border-slate-200/80 rounded-lg p-3 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-mono text-slate-600 leading-tight">
            <div>
              e<sub>g</sub>
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              +0.6 Δ<sub>o</sub>
            </div>
          </div>
          <div className="flex items-center justify-center gap-2 flex-1">
            {state.descriptor.egBoxes.map((occ, i) => (
              <SpinArrowBox
                key={i}
                occupancy={occ}
                label={`${state.descriptor.label} eg orbital ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="border-t border-dashed border-slate-300" />

        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-mono text-slate-600 leading-tight">
            <div>
              t<sub>2g</sub>
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {MINUS}0.4 Δ<sub>o</sub>
            </div>
          </div>
          <div className="flex items-center justify-center gap-2 flex-1">
            {state.descriptor.t2gBoxes.map((occ, i) => (
              <SpinArrowBox
                key={i}
                occupancy={occ}
                label={`${state.descriptor.label} t2g orbital ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 4 clearly separated numeric rows */}
      <dl className="divide-y divide-slate-100 text-xs sm:text-sm">
        <div className="py-2 flex items-center justify-between gap-2">
          <dt className="text-slate-600">
            Orbital term (LFSE / Δ<sub>o</sub>)
          </dt>
          <dd className="font-mono font-medium text-slate-900 tabular-nums">
            {formatSigned(state.lfseOverDelta, 2)}
          </dd>
        </div>

        <div className="py-2 flex items-center justify-between gap-2">
          <dt className="text-slate-600">
            Pairing term (n<sub>pairs</sub> · P)
          </dt>
          <dd className="font-mono font-medium text-slate-900 tabular-nums text-right">
            <span>{state.pairingOverP} P</span>
            {showSphericalNote && (
              <span className="block text-[11px] text-slate-500 font-sans">
                (Δn<sub>pairs</sub> = {state.extraPairsOverSpherical} above spherical)
              </span>
            )}
          </dd>
        </div>

        <div className="py-2 flex items-center justify-between gap-2">
          <dt className="font-semibold text-slate-900">
            Total E<sub>model</sub> / P
          </dt>
          <dd className="font-mono font-semibold text-base text-slate-900 tabular-nums">
            {formatSigned(state.energyOverP, 2)}
          </dd>
        </div>

        <div className="pt-2 flex items-center justify-between gap-2">
          <dt className="text-slate-600">Unpaired e⁻ &amp; Magnetism</dt>
          <dd className="inline-flex items-center gap-1.5 font-medium text-slate-900 tabular-nums">
            <Magnet className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
            <span className="font-mono">{state.descriptor.unpaired} e⁻</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-xs sm:text-sm">{state.magnetism}</span>
          </dd>
        </div>
      </dl>
    </div>
  );
}

function EnergyCrossoverPlot({ configId, ratio }: { configId: SpinConfigId; ratio: number }) {
  const xMin = 0.25;
  const xMax = 2.0;

  const atMin = compareSpinStates(configId, xMin);
  const atMax = compareSpinStates(configId, xMax);
  const atCross = compareSpinStates(configId, 1.0);
  const current = compareSpinStates(configId, ratio);

  const allVals = [
    atMin.highSpin.energyOverP,
    atMin.lowSpin.energyOverP,
    atMax.highSpin.energyOverP,
    atMax.lowSpin.energyOverP,
  ];
  const yMin = Math.floor((Math.min(...allVals) - 0.35) * 2) / 2;
  const yMax = Math.ceil((Math.max(...allVals) + 0.35) * 2) / 2;

  const width = 560;
  const height = 264;
  const padL = 62;
  const padR = 24;
  const padT = 20;
  const padB = 46;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const mapX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
  const mapY = (y: number) => padT + ((yMax - y) / (yMax - yMin)) * plotH;

  const xTicks = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
  const yTicks: number[] = [];
  const stepY = yMax - yMin > 3.5 ? 1.0 : 0.5;
  for (let v = Math.ceil(yMin / stepY) * stepY; v <= yMax + 1e-6; v += stepY) {
    yTicks.push(Math.round(v * 100) / 100);
  }

  const xCurr = mapX(ratio);
  const yHsCurr = mapY(current.highSpin.energyOverP);
  const yLsCurr = mapY(current.lowSpin.energyOverP);
  const xCross = mapX(1.0);
  const yCross = mapY(atCross.highSpin.energyOverP);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-slate-900">
            Energy Crossover: E<sub>model</sub> / P vs. Δ<sub>o</sub> / P ({SPIN_CONFIGS[configId].displayLabel})
          </h3>
          <p className="text-xs text-slate-500">
            Lower line is energetically favored. Crossing occurs at Δ<sub>o</sub> / P = 1.00.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <svg width="24" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="24" y2="4" stroke="#0d9488" strokeWidth="2.5" />
            </svg>
            <span>High spin (solid)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="24" height="8" aria-hidden="true">
              <line
                x1="0"
                y1="4"
                x2="24"
                y2="4"
                stroke="#7c3aed"
                strokeWidth="2.5"
                strokeDasharray="5 3"
              />
            </svg>
            <span>Low spin (dashed)</span>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`Line chart of E_model over P versus Delta_o over P for ${SPIN_CONFIGS[configId].displayLabel}.`}
      >
        <rect x={padL} y={padT} width={xCross - padL} height={plotH} fill="#f0fdfa" opacity="0.55" />
        <rect
          x={xCross}
          y={padT}
          width={padL + plotW - xCross}
          height={plotH}
          fill="#f5f3ff"
          opacity="0.55"
        />

        {yTicks.map((yt) => {
          const py = mapY(yt);
          const isZero = Math.abs(yt) < 1e-6;
          return (
            <g key={yt}>
              <line
                x1={padL}
                y1={py}
                x2={padL + plotW}
                y2={py}
                stroke={isZero ? '#94a3b8' : '#e2e8f0'}
                strokeWidth={isZero ? 1.25 : 1}
              />
              <text
                x={padL - 8}
                y={py + 4}
                textAnchor="end"
                fontSize="11"
                fill="#475569"
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatSigned(yt, 1)}
              </text>
            </g>
          );
        })}

        {xTicks.map((xt) => {
          const px = mapX(xt);
          const isCross = Math.abs(xt - 1.0) < 1e-6;
          return (
            <g key={xt}>
              <line
                x1={px}
                y1={padT}
                x2={px}
                y2={padT + plotH}
                stroke={isCross ? '#cbd5e1' : '#f1f5f9'}
                strokeWidth={isCross ? 1.25 : 1}
                strokeDasharray={isCross ? '3 3' : undefined}
              />
              <text
                x={px}
                y={padT + plotH + 16}
                textAnchor="middle"
                fontSize="11"
                fill={isCross ? '#0f172a' : '#475569'}
                fontWeight={isCross ? 600 : 400}
                fontFamily="IBM Plex Mono, monospace"
              >
                {xt.toFixed(2)}
              </text>
            </g>
          );
        })}

        <text
          x={padL + (xCross - padL) / 2}
          y={padT + 14}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="600"
          fill="#0f766e"
        >
          HS favored (Δₒ &lt; P)
        </text>
        <text
          x={xCross + (padL + plotW - xCross) / 2}
          y={padT + 14}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="600"
          fill="#6d28d9"
        >
          LS favored (Δₒ &gt; P)
        </text>

        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="#cbd5e1" strokeWidth="1.2" />

        <line
          x1={mapX(xMin)}
          y1={mapY(atMin.highSpin.energyOverP)}
          x2={mapX(xMax)}
          y2={mapY(atMax.highSpin.energyOverP)}
          stroke="#0d9488"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <line
          x1={mapX(xMin)}
          y1={mapY(atMin.lowSpin.energyOverP)}
          x2={mapX(xMax)}
          y2={mapY(atMax.lowSpin.energyOverP)}
          stroke="#7c3aed"
          strokeWidth="2.75"
          strokeDasharray="7 4"
          strokeLinecap="round"
        />

        <circle cx={xCross} cy={yCross} r="4.5" fill="#ffffff" stroke="#475569" strokeWidth="1.5" />

        <line
          x1={xCurr}
          y1={padT}
          x2={xCurr}
          y2={padT + plotH}
          stroke="#0f172a"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <circle cx={xCurr} cy={yHsCurr} r="6" fill="#0d9488" stroke="#ffffff" strokeWidth="2" />
        <circle cx={xCurr} cy={yLsCurr} r="6" fill="#7c3aed" stroke="#ffffff" strokeWidth="2" />

        <text x={padL + plotW / 2} y={height - 8} textAnchor="middle" fontSize="12" fontWeight="600" fill="#334155">
          Splitting-to-pairing ratio Δₒ / P
        </text>
        <text
          x="16"
          y={padT + plotH / 2}
          textAnchor="middle"
          fontSize="12"
          fontWeight="600"
          fill="#334155"
          transform={`rotate(-90 16 ${padT + plotH / 2})`}
        >
          E<tspan dy="3" fontSize="8.5">model</tspan>
          <tspan dy="-3"> / P</tspan>
        </text>
      </svg>
    </div>
  );
}

export function SpinModule() {
  const [configId, setConfigId] = useState<SpinConfigId>('d5');
  const [ratio, setRatio] = useState<number>(0.75);

  const comparison = compareSpinStates(configId, ratio);
  const config = SPIN_CONFIGS[configId];

  return (
    <div id="panel-spin" role="tabpanel" aria-labelledby="desktop-tab-spin" className="space-y-5">
      {/* Intro + Configuration Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Module 5 · Crystal-Field Trade-Off</p>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Octahedral Spin-State Competition (Δ<sub>o</sub> / P)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Compare ligand-field orbital stabilization against electron-pairing cost. Only d⁴–d⁷
              exhibit high-spin vs. low-spin competition (d⁶ is practiced on paper in UE 04 R1).
            </p>
          </div>

          <div
            role="group"
            aria-label="Select octahedral d-electron configuration"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start shrink-0"
          >
            {CONFIG_IDS.map((id) => {
              const active = configId === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setConfigId(id)}
                  className={`min-h-[42px] px-4 py-1.5 text-sm font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-violet-800 shadow-xs ring-1 ring-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {SPIN_CONFIGS[id].displayLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Slider & quick jumps */}
        <div className="pt-3 border-t border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <label htmlFor="spin-ratio-slider" className="text-sm font-semibold text-slate-900">
                Ratio Δ<sub>o</sub> / P:
              </label>
              <span className="font-mono text-lg font-semibold text-violet-800 tabular-nums">
                {ratio.toFixed(2)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Quick jump:</span>
              {QUICK_RATIOS.map((val) => {
                const isSelected = Math.abs(ratio - val) < 1e-4;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRatio(val)}
                    className={`min-h-[40px] min-w-[56px] px-3 py-1.5 text-xs sm:text-sm font-mono font-medium rounded-lg border transition-colors cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-violet-700 text-white border-violet-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {val.toFixed(2)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <input
              id="spin-ratio-slider"
              type="range"
              min={0.25}
              max={2.0}
              step={0.05}
              value={ratio}
              onChange={(e) => setRatio(parseFloat(e.target.value))}
              className="lab-slider w-full"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
              <span>0.25 (weak field)</span>
              <span>1.00 (crossover)</span>
              <span>2.00 (strong field)</span>
            </div>
          </div>

          {/* Dynamic Status Banner */}
          <div
            role="status"
            aria-live="polite"
            className={`rounded-lg border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm ${
              comparison.favored === 'degenerate'
                ? 'bg-slate-100 border-slate-300 text-slate-900'
                : comparison.favored === 'high_spin'
                ? 'bg-teal-50 border-teal-200 text-teal-950'
                : 'bg-violet-50 border-violet-200 text-violet-950'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {comparison.favored === 'degenerate'
                  ? 'Degenerate within this simplified model (Δₒ/P = 1.00)'
                  : comparison.favored === 'high_spin'
                  ? `High Spin favored (${config.displayLabel} at Δₒ / P = ${ratio.toFixed(2)})`
                  : `Low Spin favored (${config.displayLabel} at Δₒ / P = ${ratio.toFixed(2)})`}
              </span>
            </div>
            <span className="font-mono text-xs sm:text-sm tabular-nums">
              HS: {formatSigned(comparison.highSpin.energyOverP, 2)} P · LS:{' '}
              {formatSigned(comparison.lowSpin.energyOverP, 2)} P
            </span>
          </div>

          <p className="text-xs text-slate-600 font-mono tabular-nums bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
            LFSE / Δ<sub>o</sub> = {MINUS}0.4·n(t<sub>2g</sub>) + 0.6·n(e<sub>g</sub>) &nbsp;|&nbsp;
            E<sub>model</sub> / P = (LFSE / Δ<sub>o</sub>)·(Δ<sub>o</sub> / P) + n<sub>pairs</sub>
          </p>
        </div>
      </section>

      {/* Interactive Energy Crossover Plot */}
      <EnergyCrossoverPlot configId={configId} ratio={ratio} />

      {/* Synchronized HS vs LS Orbital Box Diagrams */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SpinStateCard
          state={comparison.highSpin}
          isFavored={comparison.favored === 'high_spin'}
          isDegenerate={comparison.favored === 'degenerate'}
          accent="teal"
          showSphericalNote={configId === 'd7'}
        />
        <SpinStateCard
          state={comparison.lowSpin}
          isFavored={comparison.favored === 'low_spin'}
          isDegenerate={comparison.favored === 'degenerate'}
          accent="violet"
          showSphericalNote={configId === 'd7'}
        />
      </section>

      {/* Mandatory Scientific Clarifications */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs sm:text-sm text-slate-700 space-y-1">
          <p className="font-semibold text-slate-900">
            Low spin reduces unpaired electrons, but does NOT automatically mean diamagnetic!
          </p>
          <p className="leading-relaxed">
            All six states across d⁴, d⁵, and d⁷ are{' '}
            <strong className="text-slate-900">paramagnetic</strong> (unpaired counts drop{' '}
            <span className="font-mono">4→2</span>, <span className="font-mono">5→1</span>, and{' '}
            <span className="font-mono">3→1</span>). Even in strong fields, at least one unpaired
            electron remains.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs sm:text-sm text-slate-700 space-y-1">
          <p className="font-semibold text-slate-900">
            Spherical-field pairing baseline (especially for d⁷)
          </p>
          <p className="leading-relaxed">
            In d⁷, the spherical reference already has 2 pairs (n<sub>pairs</sub> = 2 for HS, 3 for
            LS). Counting total pairs versus extra pairs (Δn<sub>pairs</sub> = 0 vs. 1) shifts both
            lines equally by +2 P without changing their difference or the Δ<sub>o</sub> / P = 1.00
            crossover.
          </p>
        </div>
      </section>

      {/* Model limits */}
      <section className="bg-slate-100/70 border border-slate-200 rounded-xl p-4 flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
        <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="text-slate-900">Model limits:</strong> Simplified electrostatic
          crystal-field model comparing two idealized spin limits; omits free-ion interelectronic
          repulsion energy, covalency, Jahn–Teller distortion, and temperature-dependent
          spin-crossover entropy.
        </p>
      </section>
    </div>
  );
}
