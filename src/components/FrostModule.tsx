import { useState } from 'react';
import { Minus, Plus, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { MINUS, formatSigned } from '../chemistry/formatting';
import {
  FROST_PRESETS,
  computeFrostCircle,
  formatFrostFormulaReadout,
  type FrostCalculationResult,
  type FrostVertex,
} from '../chemistry/frostModel';
import type { OrbitalOccupancy } from '../chemistry/moModel';

function BrokenLoopC5H6Diagram() {
  // Regular pentagon for C5H6 highlighting C1 (sp3 CH2) break
  const pts = [
    { x: 150, y: 58, lx: 150, ly: 24, label: 'C1 (CH₂)', sp3: true },
    { x: 224, y: 112, lx: 256, ly: 108, label: 'C2 (CH)', sp3: false },
    { x: 196, y: 198, lx: 224, ly: 222, label: 'C3 (CH)', sp3: false },
    { x: 104, y: 198, lx: 76, ly: 222, label: 'C4 (CH)', sp3: false },
    { x: 76, y: 112, lx: 44, ly: 108, label: 'C5 (CH)', sp3: false },
  ];

  const inset = (p: { x: number; y: number }, f: number) => ({
    x: 150 + (p.x - 150) * f,
    y: 136 + (p.y - 136) * f,
  });

  return (
    <div className="bg-white border border-amber-300 rounded-xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row gap-6 items-center">
        <svg
          viewBox="0 0 300 245"
          className="w-full max-w-[290px] h-auto shrink-0 select-none"
          role="img"
          aria-label="2D ring schematic of cyclopentadiene C5H6 showing an sp3 CH2 break at C1 interrupting cyclic conjugation"
        >
          {/* Pentagon sigma frame */}
          <polygon
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="#fffbeb"
            fillOpacity="0.45"
            stroke="#334155"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Two double bonds C2=C3 and C4=C5 */}
          <line
            x1={inset(pts[1], 0.84).x}
            y1={inset(pts[1], 0.84).y}
            x2={inset(pts[2], 0.84).x}
            y2={inset(pts[2], 0.84).y}
            stroke="#0d9488"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1={inset(pts[3], 0.84).x}
            y1={inset(pts[3], 0.84).y}
            x2={inset(pts[4], 0.84).x}
            y2={inset(pts[4], 0.84).y}
            stroke="#0d9488"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Partial open conjugation arc along C5-C4-C3-C2 */}
          <polyline
            points={[pts[4], pts[3], pts[2], pts[1]]
              .map((p) => {
                const ip = inset(p, 0.72);
                return `${ip.x},${ip.y}`;
              })
              .join(' ')}
            fill="none"
            stroke="#0d9488"
            strokeWidth="3"
            strokeDasharray="5 3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Highlight break at C1 */}
          <circle
            cx={pts[0].x}
            cy={pts[0].y}
            r="22"
            fill="none"
            stroke="#d97706"
            strokeWidth="2.2"
            strokeDasharray="4 3"
          />

          {pts.map((p) => (
            <g key={p.label}>
              <circle
                cx={p.x}
                cy={p.y}
                r="14"
                fill={p.sp3 ? '#fef3c7' : '#0d9488'}
                stroke={p.sp3 ? '#b45309' : '#0f766e'}
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={p.y + 4}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill={p.sp3 ? '#92400e' : '#ffffff'}
              >
                {p.sp3 ? 'sp³' : 'p'}
              </text>
              <text
                x={p.lx}
                y={p.ly}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#0f172a"
              >
                {p.label}
              </text>
            </g>
          ))}

          <text
            x="150"
            y="236"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#b45309"
          >
            sp³ CH₂ breaks cyclic p-orbital loop
          </text>
        </svg>

        <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-base">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
            <span>Cyclopentadiene (C₅H₆): Nonaromatic — NOT Antiaromatic!</span>
          </div>
          <p>
            Before drawing any Frost circle or counting <span className="font-mono">4k + 2</span> vs.{' '}
            <span className="font-mono">4k</span> electrons, check the{' '}
            <strong>structural prerequisites</strong>:
          </p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Cyclic ring? <strong>Yes</strong> (5-membered ring).</li>
            <li>
              Continuous perpendicular p-orbital loop around all ring atoms?{' '}
              <strong className="text-amber-900">No!</strong> C1 is an <strong>sp³ CH₂</strong>{' '}
              carbon with four σ bonds and no perpendicular p orbital.
            </li>
            <li>
              Planar fully conjugated π loop? <strong className="text-amber-900">No</strong> — conjugation stops at C1.
            </li>
          </ol>
          <p className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-amber-950">
            Although C₅H₆ contains 4 π electrons in two double bonds, a Frost circle does{' '}
            <strong>not</strong> apply because cyclic delocalization is broken. Removing H⁺ from
            C1 converts it to <strong>C₅H₅⁻</strong> (5 p orbitals, 6 π e⁻, aromatic).
          </p>
        </div>
      </div>
    </div>
  );
}

function FrostCircleSvg({
  result,
  selectedM,
  onSelectM,
}: {
  result: FrostCalculationResult;
  selectedM: number;
  onSelectM: (m: number) => void;
}) {
  const width = 620;
  const height = 340;
  const circleCx = 160;
  const circleCy = 170;
  const radius = 114; // corresponds to 2B
  const ladderLeft = 365;

  const mapEnergyY = (hB: number) => circleCy - (hB / 2) * radius;

  const selectedVertex: FrostVertex =
    result.vertices.find((v) => v.m === selectedM) ?? result.vertices[0];

  const isVertexHighlighted = (m: number) =>
    m === selectedVertex.m || m === selectedVertex.partnerM;

  const drawArrows = (cx: number, cy: number, occ: OrbitalOccupancy) => {
    if (occ === 0) return null;
    const xUp = occ === 2 ? cx - 6 : cx;
    return (
      <g pointerEvents="none">
        <g stroke="#0f172a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1={xUp} y1={cy + 8} x2={xUp} y2={cy - 8} />
          <polyline points={`${xUp - 3},${cy - 4} ${xUp},${cy - 8} ${xUp + 3},${cy - 4}`} />
        </g>
        {occ === 2 && (
          <g stroke="#7c3aed" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <line x1={cx + 6} y1={cy - 8} x2={cx + 6} y2={cy + 8} />
            <polyline points={`${cx + 3},${cy + 4} ${cx + 6},${cy + 8} ${cx + 9},${cy + 4}`} />
          </g>
        )}
      </g>
    );
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none"
      role="img"
      aria-label={`Frost circle and MO energy ladder for ${result.ringFormula} (n=${result.n}, ${result.piElectrons} pi electrons).`}
    >
      {/* Subtle bonding vs antibonding background shading on ladder */}
      <rect x="330" y={circleCy} width="276" height={radius + 26} rx="8" fill="#f0fdfa" opacity="0.55" />
      <rect x="330" y={circleCy - radius - 26} width="276" height={radius + 26} rx="8" fill="#fff1f2" opacity="0.45" />

      {/* Horizontal α (h = 0) reference line across both circle & ladder */}
      <line
        x1="28"
        y1={circleCy}
        x2="600"
        y2={circleCy}
        stroke="#64748b"
        strokeWidth="1.4"
        strokeDasharray="6 4"
      />
      <text
        x="32"
        y={circleCy - 6}
        fontSize="11"
        fontWeight="600"
        fontFamily="IBM Plex Mono, monospace"
        fill="#475569"
      >
        E = α (h = 0)
      </text>
      <text x="596" y={circleCy - 8} textAnchor="end" fontSize="10" fontWeight="600" fill="#be123c">
        Antibonding (E &gt; α)
      </text>
      <text x="596" y={circleCy + 14} textAnchor="end" fontSize="10" fontWeight="600" fill="#0f766e">
        Bonding (E &lt; α)
      </text>

      {/* Circumscribed circle of radius 2B */}
      <circle
        cx={circleCx}
        cy={circleCy}
        r={radius}
        fill="#ffffff"
        fillOpacity="0.65"
        stroke="#94a3b8"
        strokeWidth="1.5"
      />
      <text
        x={circleCx}
        y="24"
        textAnchor="middle"
        fontSize="11"
        fontWeight="600"
        fill="#475569"
      >
        Radius = 2B (B = |β|), vertex-down (m = 0 at {MINUS}90°)
      </text>

      {/* Inscribed regular n-gon */}
      <polygon
        points={result.vertices
          .map((v) => `${circleCx + v.svgX * radius},${circleCy - v.svgY * radius}`)
          .join(' ')}
        fill="#ede9fe"
        fillOpacity="0.4"
        stroke="#7c3aed"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Projection guides & MO ladder levels */}
      {result.levels.map((lvl) => {
        const y = mapEnergyY(lvl.heightB);
        const isHighlighted = lvl.vertices.some((v) => isVertexHighlighted(v.m));
        const rightmostVertexX = Math.max(...lvl.vertices.map((v) => circleCx + v.svgX * radius));
        const isDeg = lvl.vertices.length === 2;

        return (
          <g
            key={lvl.levelIndex}
            role="button"
            tabIndex={0}
            aria-label={`Inspect orbital level at ${formatSigned(lvl.heightB, 2, true)} B (m = ${lvl.vertices
              .map((v) => v.m)
              .join(' & ')})`}
            onClick={() => onSelectM(lvl.vertices[0].m)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectM(lvl.vertices[0].m);
              }
            }}
            className="cursor-pointer focus:outline-none"
          >
            {/* Projection dashed guide */}
            <line
              x1={rightmostVertexX}
              y1={y}
              x2={ladderLeft - 8}
              y2={y}
              stroke={isHighlighted ? '#7c3aed' : '#cbd5e1'}
              strokeWidth={isHighlighted ? 2 : 1.2}
              strokeDasharray={isHighlighted ? '4 2' : '3 4'}
            />

            {/* Clickable hit strip */}
            <rect
              x={ladderLeft - 6}
              y={y - 13}
              width="230"
              height="26"
              rx="6"
              fill={isHighlighted ? '#f5f3ff' : 'transparent'}
              stroke={isHighlighted ? '#c4b5fd' : 'none'}
            />

            {/* Orbital lines */}
            {isDeg ? (
              <>
                <line
                  x1={ladderLeft + 4}
                  y1={y}
                  x2={ladderLeft + 46}
                  y2={y}
                  stroke={isHighlighted ? '#6d28d9' : '#0f172a'}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <line
                  x1={ladderLeft + 58}
                  y1={y}
                  x2={ladderLeft + 100}
                  y2={y}
                  stroke={isHighlighted ? '#6d28d9' : '#0f172a'}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                {drawArrows(ladderLeft + 25, y, lvl.slots[0])}
                {drawArrows(ladderLeft + 79, y, lvl.slots[1])}
              </>
            ) : (
              <>
                <line
                  x1={ladderLeft + 28}
                  y1={y}
                  x2={ladderLeft + 76}
                  y2={y}
                  stroke={isHighlighted ? '#6d28d9' : '#0f172a'}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                {drawArrows(ladderLeft + 52, y, lvl.slots[0])}
              </>
            )}

            {/* Signed energy label in units of B */}
            <text
              x={ladderLeft + 114}
              y={y + 4}
              fontSize="11.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={isHighlighted ? 700 : 500}
              fill={isHighlighted ? '#5b21b6' : '#334155'}
            >
              {formatSigned(lvl.heightB, 2, true)} B
            </text>
            <text
              x={ladderLeft + 184}
              y={y + 4}
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fill="#64748b"
            >
              m={lvl.vertices.map((v) => v.m).join(',')}
            </text>
          </g>
        );
      })}

      {/* Clickable polygon vertices numbered anticlockwise 0 .. n-1 */}
      {result.vertices.map((v) => {
        const vx = circleCx + v.svgX * radius;
        const vy = circleCy - v.svgY * radius;
        const lx = circleCx + v.svgX * (radius + 17);
        const ly = circleCy - v.svgY * (radius + 17);
        const active = isVertexHighlighted(v.m);

        return (
          <g
            key={v.m}
            role="button"
            tabIndex={0}
            aria-label={`Inspect polygon vertex m = ${v.m} at ${formatSigned(v.heightB, 3, true)} B`}
            onClick={() => onSelectM(v.m)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectM(v.m);
              }
            }}
            className="cursor-pointer focus:outline-none"
          >
            <circle cx={vx} cy={vy} r="14" fill="transparent" />
            <circle
              cx={vx}
              cy={vy}
              r={active ? 7 : 5}
              fill={active ? '#7c3aed' : '#0d9488'}
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={lx}
              y={ly + 4}
              textAnchor="middle"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={active ? 700 : 600}
              fill={active ? '#5b21b6' : '#334155'}
            >
              {v.m}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function FrostModule() {
  const [n, setN] = useState<number>(5);
  const [piElectrons, setPiElectrons] = useState<number>(6);
  const [selectedM, setSelectedM] = useState<number>(1);
  const [loopMode, setLoopMode] = useState<'continuous' | 'broken'>('continuous');

  const result = computeFrostCircle(n, piElectrons);
  const safeSelectedM = selectedM < n ? selectedM : 0;
  const inspectedVertex = result.vertices[safeSelectedM] ?? result.vertices[0];

  const handleSetN = (nextN: number) => {
    const clamped = Math.min(10, Math.max(3, nextN));
    setN(clamped);
    setPiElectrons((prev) => Math.min(2 * clamped, prev));
    setSelectedM((prev) => (prev < clamped ? prev : 0));
  };

  const handleApplyPreset = (presetN: number, presetE: number) => {
    setLoopMode('continuous');
    setN(presetN);
    setPiElectrons(presetE);
    setSelectedM(1 < presetN ? 1 : 0);
  };

  return (
    <div id="panel-frost" role="tabpanel" aria-labelledby="desktop-tab-frost" className="space-y-4">
      {/* Header + Structural Reality Gate */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Module 2 · Hückel π-Manifolds</p>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
              Universal Frost Circle &amp; Aromaticity Lab
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Construct Frost–Musulin polygons for any ring size n = 3–10, inspect exact DEG formulas, and verify conjugation prerequisites first.
            </p>
          </div>

          {/* Structural Reality Gate Toggle */}
          <div
            role="group"
            aria-label="Structural reality gate"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start shrink-0"
          >
            <button
              type="button"
              aria-pressed={loopMode === 'continuous'}
              onClick={() => setLoopMode('continuous')}
              className={`min-h-[42px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md cursor-pointer whitespace-nowrap ${
                loopMode === 'continuous'
                  ? 'bg-white text-teal-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Continuous planar p-loop
            </button>
            <button
              type="button"
              aria-pressed={loopMode === 'broken'}
              onClick={() => setLoopMode('broken')}
              className={`min-h-[42px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md cursor-pointer whitespace-nowrap ${
                loopMode === 'broken'
                  ? 'bg-amber-50 text-amber-950 shadow-xs ring-1 ring-amber-300'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Broken loop (sp³ C₅H₆)
            </button>
          </div>
        </div>

        {/* Preset chips */}
        {loopMode === 'continuous' && (
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Presets:</span>
            {FROST_PRESETS.map((p) => {
              const active = n === p.n && piElectrons === p.piElectrons;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleApplyPreset(p.n, p.piElectrons)}
                  className={`min-h-[40px] px-3 py-1 text-xs sm:text-sm font-medium rounded-lg border cursor-pointer ${
                    active
                      ? 'bg-violet-700 text-white border-violet-700'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {loopMode === 'broken' ? (
        <BrokenLoopC5H6Diagram />
      ) : (
        <>
          {/* Sliders & Steppers */}
          <section className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Ring size n */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="frost-n-slider" className="text-sm font-semibold text-slate-900">
                  Ring size n
                </label>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease ring size n"
                    disabled={n <= 3}
                    onClick={() => handleSetN(n - 1)}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono font-semibold text-base w-10 text-center tabular-nums text-violet-800">
                    {n}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase ring size n"
                    disabled={n >= 10}
                    onClick={() => handleSetN(n + 1)}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <input
                id="frost-n-slider"
                type="range"
                min={3}
                max={10}
                step={1}
                value={n}
                onChange={(e) => handleSetN(Number(e.target.value))}
                className="lab-slider w-full"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500">
                <span>n = 3</span>
                <span>n = 6</span>
                <span>n = 10</span>
              </div>
            </div>

            {/* pi electron count */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="frost-e-slider" className="text-sm font-semibold text-slate-900">
                  π electrons ({result.ringFormula})
                </label>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease pi electron count"
                    disabled={piElectrons <= 0}
                    onClick={() => setPiElectrons((e) => Math.max(0, e - 1))}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono font-semibold text-base w-10 text-center tabular-nums text-teal-800">
                    {piElectrons}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase pi electron count"
                    disabled={piElectrons >= 2 * n}
                    onClick={() => setPiElectrons((e) => Math.min(2 * n, e + 1))}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <input
                id="frost-e-slider"
                type="range"
                min={0}
                max={2 * n}
                step={1}
                value={piElectrons}
                onChange={(e) => setPiElectrons(Number(e.target.value))}
                className="lab-slider w-full"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500">
                <span>0 e⁻</span>
                <span>{n} e⁻ (neutral)</span>
                <span>{2 * n} e⁻ (full)</span>
              </div>
            </div>
          </section>

          {/* Interactive SVG + Formula Inspector */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                  {result.ringFormula} · Frost Circle &amp; Energy Ladder
                </h3>
                <p className="text-xs text-slate-500">
                  Tap any vertex or orbital line to inspect its mirror partner and exact DEG formula.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border self-start ${
                  result.classification === 'aromatic'
                    ? 'bg-teal-50 text-teal-900 border-teal-200'
                    : result.classification === 'antiaromatic_model'
                    ? 'bg-rose-50 text-rose-900 border-rose-200'
                    : 'bg-amber-50 text-amber-900 border-amber-200'
                }`}
              >
                {result.classification === 'aromatic' ? (
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                )}
                <span>{result.classificationLabel}</span>
              </span>
            </div>

            <FrostCircleSvg
              result={result}
              selectedM={safeSelectedM}
              onSelectM={setSelectedM}
            />

            {/* Tap-to-inspect DEG calculator formula readout */}
            <div className="bg-violet-50/70 border border-violet-200 rounded-lg px-4 py-3 space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                <div className="text-xs sm:text-sm text-violet-950">
                  <span className="font-semibold">Calculator formula (DEG mode): </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatFrostFormulaReadout(inspectedVertex)}
                  </span>
                </div>
                <span className="text-xs font-mono text-violet-800 tabular-nums shrink-0">
                  h<sub>m</sub> = 2 × sin(m × 360°/{n} {MINUS} 90°)
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-violet-900/90">
                Keep <span className="font-mono">360/n</span> unrounded in DEG mode; round only the final height.
              </p>
            </div>

            {/* Summary metrics */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-2.5">
                <dt className="text-slate-500">Bonding / Nonb. / Antib.</dt>
                <dd className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
                  {result.bondingElectrons} / {result.nonbondingElectrons} /{' '}
                  {result.antibondingElectrons}
                </dd>
              </div>
              <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-2.5">
                <dt className="text-slate-500">Unpaired e⁻</dt>
                <dd className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
                  {result.unpaired} e⁻
                </dd>
              </div>
              <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-2.5">
                <dt className="text-slate-500">
                  Total π energy (E<sub>π</sub> {MINUS} N<sub>π</sub>α)
                </dt>
                <dd className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
                  E<sub>π</sub> {MINUS} {result.piElectrons}α ={' '}
                  {formatSigned(result.totalPiEnergyB, 3, true)} B
                </dd>
              </div>
              <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-2.5">
                <dt className="text-slate-500">Formal ring charge</dt>
                <dd className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
                  {result.formalCharge === 0
                    ? '0 (neutral)'
                    : result.formalCharge > 0
                    ? `+${result.formalCharge}`
                    : `${MINUS}${Math.abs(result.formalCharge)}`}
                </dd>
              </div>
            </dl>

            {/* Real-chemistry warning when relevant */}
            {result.realChemistryWarning && (
              <div
                role="status"
                className="rounded-lg bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-amber-950"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-semibold">Real-chemistry check: </span>
                  <span>{result.realChemistryWarning}</span>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Model limits footer */}
      <section className="bg-slate-100/70 border border-slate-200 rounded-xl p-4 flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
        <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="text-slate-900">Model limits:</strong> Frost–Musulin diagrams assume an
          idealized planar, regular, fully conjugated monocyclic ring with equal bond lengths and
          identical p-orbital overlap (simple Hückel theory). Always verify structural continuity
          before applying 4k + 2 vs. 4k.
        </p>
      </section>
    </div>
  );
}
