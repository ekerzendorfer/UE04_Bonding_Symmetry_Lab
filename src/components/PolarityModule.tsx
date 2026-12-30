import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Move3d,
  CheckCircle2,
  CircleSlash,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  projectOrthographic,
  scale3,
  type CameraAngles,
} from '../chemistry/geometry3d';
import {
  METHANE_SERIES_ALL,
  computeAb2Polarity,
  computeAb3Polarity,
  computeMethaneSeriesStep,
  computeTrigonalSubstitution,
  type MethaneSeriesEntry,
} from '../chemistry/polarityModel';
import { MINUS } from '../chemistry/formatting';

function drawDipoleArrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2.6,
  withPlusCross = true
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 4) return null;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  // Arrowhead at (x2, y2)
  const hl = 9;
  const hw = 4.5;
  const bx = x2 - ux * hl;
  const by = y2 - uy * hl;

  // Chemical dipole "+" crossbar near tail
  const cx = x1 + ux * Math.min(14, len * 0.28);
  const cy = y1 + uy * Math.min(14, len * 0.28);

  return (
    <g stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <polyline points={`${bx + nx * hw},${by + ny * hw} ${x2},${y2} ${bx - nx * hw},${by - ny * hw}`} />
      {withPlusCross && (
        <line
          x1={cx - nx * 5.5}
          y1={cy - ny * 5.5}
          x2={cx + nx * 5.5}
          y2={cy + ny * 5.5}
          strokeWidth={2}
        />
      )}
    </g>
  );
}

function Methane3DVectorViewer({ entry }: { entry: MethaneSeriesEntry }) {
  const [camera, setCamera] = useState<CameraAngles>(CAMERA_PRESETS.iso);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const width = 340;
  const height = 270;
  const cx = width / 2;
  const cy = height / 2;
  const scale = 78;

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, yaw: camera.yaw, pitch: camera.pitch };
  };
  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setCamera({
      yaw: dragRef.current.yaw + dx * 0.012,
      pitch: Math.max(-1.4, Math.min(1.4, dragRef.current.pitch + dy * 0.012)),
    });
  };
  const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragRef.current = null;
    }
  };

  const centerProj = projectOrthographic({ x: 0, y: 0, z: 0 }, camera, cx, cy, scale);
  const atoms = entry.bondVectors3D.map((b) => {
    const pos = scale3(b.dir, 1.32);
    const proj = projectOrthographic(pos, camera, cx, cy, scale);
    return { ...b, proj };
  });

  const netEnd = projectOrthographic(scale3(entry.netVector3D, 1.05), camera, cx, cy, scale);

  const drawItems = [
    ...atoms.map((a) => ({
      depth: (centerProj.depth + a.proj.depth) / 2 - 0.01,
      key: `bond-${a.id}`,
      el: (
        <g key={`bond-${a.id}`}>
          <line
            x1={centerProj.sx}
            y1={centerProj.sy}
            x2={a.proj.sx}
            y2={a.proj.sy}
            stroke={a.element === 'Cl' ? '#0f766e' : '#94a3b8'}
            strokeWidth={a.element === 'Cl' ? 4 : 3}
            strokeLinecap="round"
          />
        </g>
      ),
    })),
    {
      depth: centerProj.depth,
      key: 'atom-C',
      el: (
        <g key="atom-C">
          <circle cx={centerProj.sx} cy={centerProj.sy} r="16" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
          <text x={centerProj.sx} y={centerProj.sy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
            C
          </text>
        </g>
      ),
    },
    ...atoms.map((a) => ({
      depth: a.proj.depth,
      key: `atom-${a.id}`,
      el: (
        <g key={`atom-${a.id}`}>
          <circle
            cx={a.proj.sx}
            cy={a.proj.sy}
            r={a.element === 'Cl' ? 18 : 12}
            fill={a.element === 'Cl' ? '#059669' : '#f8fafc'}
            stroke={a.element === 'Cl' ? '#065f46' : '#475569'}
            strokeWidth="1.6"
          />
          <text
            x={a.proj.sx}
            y={a.proj.sy + 4}
            textAnchor="middle"
            fontSize={a.element === 'Cl' ? '11' : '10'}
            fontWeight="700"
            fill={a.element === 'Cl' ? '#ffffff' : '#0f172a'}
          >
            {a.element}
          </text>
        </g>
      ),
    })),
  ].sort((a, b) => a.depth - b.depth);

  return (
    <div className="relative bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
      <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-white/85 border border-slate-200 rounded px-2 py-0.5">
        <Move3d className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
        <span>Drag 3D</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
        className="w-full h-[250px] sm:h-[270px] block cursor-grab active:cursor-grabbing select-none"
        role="img"
        aria-label={`Rotatable 3D tetrahedral dipole model of ${entry.formula}. Idealized vector sum ${entry.idealDeltaMu.toFixed(2)} Delta mu; experimental dipole ${entry.experimentalDebye.toFixed(2)} Debye.`}
      >
        {drawItems.map((d) => d.el)}
        {/* Prominent net dipole arrow in violet */}
        {entry.idealDeltaMu > 0.01 ? (
          <g>
            {drawDipoleArrow(centerProj.sx, centerProj.sy, netEnd.sx, netEnd.sy, '#7c3aed', 3.4, true)}
            <text
              x={netEnd.sx + 8}
              y={netEnd.sy - 6}
              fontSize="11.5"
              fontWeight="700"
              fill="#6d28d9"
            >
              μ<tspan dy="2.5" fontSize="8">net</tspan>
            </text>
          </g>
        ) : (
          <g>
            <rect x="116" y="232" width="108" height="24" rx="6" fill="#ffffff" stroke="#cbd5e1" />
            <text x="170" y="248" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
              μ_net = 0 (cancel)
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

function RealityCardNh3Nf3Co() {
  const [open, setOpen] = useState(true);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-slate-900">
              Where Simple Bond Dipoles Fail · NH₃ vs. NF₃ &amp; CO
            </h3>
            <p className="text-xs text-slate-500">
              Why electronegativity differences (ΔEN) alone cannot predict exact Debye values
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="w-5 h-5 text-slate-500 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* NH3 vs NF3 vector sketch */}
          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-3">
            <svg
              viewBox="0 0 420 170"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Vector comparison of NH3 (1.47 D, lone pair reinforces N-H dipoles) and NF3 (0.23 D, lone pair opposes N-F dipoles)"
            >
              {/* Left: NH3 */}
              <text x="100" y="18" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
                NH₃ · μ = 1.47 D
              </text>
              {/* Lone pair lobe up */}
              <ellipse cx="100" cy="52" rx="14" ry="20" fill="#ede9fe" stroke="#7c3aed" strokeWidth="1.4" strokeDasharray="3 2" />
              <circle cx="96" cy="48" r="2" fill="#6d28d9" />
              <circle cx="104" cy="48" r="2" fill="#6d28d9" />
              {/* N atom */}
              <circle cx="100" cy="84" r="13" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.5" />
              <text x="100" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">N</text>
              {/* 3 H atoms below */}
              {[[64, 122], [100, 130], [136, 122]].map(([hx, hy], i) => (
                <g key={i}>
                  <line x1="100" y1="95" x2={hx} y2={hy - 8} stroke="#64748b" strokeWidth="2" />
                  <circle cx={hx} cy={hy} r="9" fill="#ffffff" stroke="#475569" strokeWidth="1.3" />
                  <text x={hx} y={hy + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">H</text>
                </g>
              ))}
              {/* Reinforcing arrows: lone pair UP + bond resultant UP */}
              {drawDipoleArrow(158, 92, 158, 42, '#7c3aed', 2.4, false)}
              <text x="164" y="56" fontSize="9.5" fontWeight="600" fill="#6d28d9">LP ↑</text>
              {drawDipoleArrow(158, 132, 158, 96, '#0d9488', 2.4, false)}
              <text x="164" y="122" fontSize="9.5" fontWeight="600" fill="#0f766e">N–H ↑</text>
              <text x="100" y="158" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f766e">
                Vectors reinforce (large μ)
              </text>

              {/* Divider */}
              <line x1="210" y1="14" x2="210" y2="156" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />

              {/* Right: NF3 */}
              <text x="310" y="18" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
                NF₃ · μ = 0.23 D
              </text>
              <ellipse cx="310" cy="52" rx="14" ry="20" fill="#ede9fe" stroke="#7c3aed" strokeWidth="1.4" strokeDasharray="3 2" />
              <circle cx="306" cy="48" r="2" fill="#6d28d9" />
              <circle cx="314" cy="48" r="2" fill="#6d28d9" />
              <circle cx="310" cy="84" r="13" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.5" />
              <text x="310" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">N</text>
              {[[274, 122], [310, 130], [346, 122]].map(([fx, fy], i) => (
                <g key={i}>
                  <line x1="310" y1="95" x2={fx} y2={fy - 10} stroke="#0f766e" strokeWidth="2" />
                  <circle cx={fx} cy={fy} r="10" fill="#0d9488" stroke="#115e59" strokeWidth="1.3" />
                  <text x={fx} y={fy + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">F</text>
                </g>
              ))}
              {/* Opposing arrows: lone pair UP vs N-F resultant DOWN */}
              {drawDipoleArrow(368, 86, 368, 42, '#7c3aed', 2.4, false)}
              <text x="374" y="56" fontSize="9.5" fontWeight="600" fill="#6d28d9">LP ↑</text>
              {drawDipoleArrow(368, 92, 368, 136, '#e11d48', 2.4, false)}
              <text x="374" y="128" fontSize="9.5" fontWeight="600" fill="#be123c">N–F ↓</text>
              <text x="310" y="158" textAnchor="middle" fontSize="10" fontWeight="600" fill="#be123c">
                Vectors largely cancel (tiny μ)
              </text>
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>
              <strong>NH₃ (1.47 D) vs. NF₃ (0.23 D):</strong> Although N–F bonds are more polar than
              N–H bonds, the nitrogen lone-pair dipole points <em>with</em> the H→N bond dipoles in
              NH₃, but <em>against</em> the N→F bond dipoles in NF₃ — causing strong partial
              cancellation.
            </p>
            <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3 text-xs text-amber-950">
              <strong className="text-slate-900">CO (0.11 D, nearly nonpolar):</strong> Despite a
              large electronegativity difference (ΔEN = 0.89), formal charge separation (C<sup>{MINUS}</sup>≡O<sup>+</sup>)
              and the carbon-centered lone pair (3σ HOMO) nearly cancel the bond polarization —
              pointing slightly from O toward C!
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Experimental gas-phase dipole moments:{' '}
              <a
                href="https://cccbdb.nist.gov/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-slate-300 hover:text-slate-800"
              >
                NIST CCCBDB
              </a>
              .
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export function PolarityModule() {
  const [subMode, setSubMode] = useState<'bend' | 'series'>('bend');

  // Mode A state
  const [bendType, setBendType] = useState<'AB2' | 'AB3'>('AB2');
  const [ab2Angle, setAb2Angle] = useState<number>(135);
  const [ab3Tilt, setAb3Tilt] = useState<number>(22);
  const [bondDipole, setBondDipole] = useState<number>(1.0);

  // Mode B state
  const [scaffold, setScaffold] = useState<'alkene' | 'trigonal' | 'methane'>('alkene');
  const [alkeneIsomer, setAlkeneIsomer] = useState<'cis' | 'trans'>('cis');
  const [trigSubs, setTrigSubs] = useState<['F' | 'Cl', 'F' | 'Cl', 'F' | 'Cl']>(['F', 'F', 'Cl']);
  const [methaneCl, setMethaneCl] = useState<0 | 1 | 2 | 3 | 4>(2);

  const ab2 = computeAb2Polarity(ab2Angle, bondDipole);
  const ab3 = computeAb3Polarity(ab3Tilt, bondDipole);
  const trig = computeTrigonalSubstitution(trigSubs);
  const methaneEntry = computeMethaneSeriesStep(methaneCl);

  const toggleTrigAt = (idx: 0 | 1 | 2) => {
    setTrigSubs((prev) => {
      const next = [...prev] as ['F' | 'Cl', 'F' | 'Cl', 'F' | 'Cl'];
      next[idx] = next[idx] === 'F' ? 'Cl' : 'F';
      return next;
    });
  };

  return (
    <div
      id="panel-polarity"
      role="tabpanel"
      aria-labelledby="desktop-tab-polarity"
      className="space-y-5"
    >
      {/* Header + Sub-mode switch */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Module 4 · Geometry &amp; Vector Addition</p>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Molecular Polarity &amp; Vector-Addition Studio
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Deform molecular geometries to watch bond dipoles add tip-to-tail, test substitution series, and compare ideal vector sums with real Debye data.
            </p>
          </div>

          <div
            role="group"
            aria-label="Polarity studio mode"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start shrink-0"
          >
            <button
              type="button"
              aria-pressed={subMode === 'bend'}
              onClick={() => setSubMode('bend')}
              className={`min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subMode === 'bend'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bend &amp; Add
            </button>
            <button
              type="button"
              aria-pressed={subMode === 'series'}
              onClick={() => setSubMode('series')}
              className={`min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subMode === 'series'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Substitution Series
            </button>
          </div>
        </div>
      </section>

      {subMode === 'bend' ? (
        <section className="space-y-4">
          {/* Controls Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div
                role="group"
                aria-label="Choose bendable molecular template"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start"
              >
                <button
                  type="button"
                  aria-pressed={bendType === 'AB2'}
                  onClick={() => setBendType('AB2')}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                    bendType === 'AB2'
                      ? 'bg-white text-violet-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  AB₂ (Linear ↔ Bent)
                </button>
                <button
                  type="button"
                  aria-pressed={bendType === 'AB3'}
                  onClick={() => setBendType('AB3')}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                    bendType === 'AB3'
                      ? 'bg-white text-violet-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  AB₃ (Planar ↔ Pyramidal)
                </button>
              </div>

              {/* Quick angle presets */}
              <div className="flex flex-wrap gap-1.5">
                {bendType === 'AB2'
                  ? [
                      { label: '180° (CO₂)', val: 180 },
                      { label: '120°', val: 120 },
                      { label: '104.5° (H₂O)', val: 104.5 },
                      { label: '90°', val: 90 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setAb2Angle(p.val)}
                        className={`min-h-[38px] px-2.5 py-1 text-xs font-mono font-medium rounded-lg border cursor-pointer ${
                          Math.abs(ab2Angle - p.val) < 0.2
                            ? 'bg-violet-700 text-white border-violet-700'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))
                  : [
                      { label: '0° (BF₃ planar)', val: 0 },
                      { label: '22° (NH₃ pyramidal)', val: 22 },
                      { label: '35° (steep)', val: 35 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setAb3Tilt(p.val)}
                        className={`min-h-[38px] px-2.5 py-1 text-xs font-mono font-medium rounded-lg border cursor-pointer ${
                          Math.abs(ab3Tilt - p.val) < 0.5
                            ? 'bg-violet-700 text-white border-violet-700'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {bendType === 'AB2' ? (
                <div className="space-y-2">
                  <div className="flex justify-between items-baseline">
                    <label htmlFor="ab2-angle-slider" className="text-sm font-medium text-slate-700">
                      Bond angle θ (B–A–B)
                    </label>
                    <span className="font-mono font-semibold text-base text-violet-800 tabular-nums">
                      {ab2Angle.toFixed(1)}°
                    </span>
                  </div>
                  <input
                    id="ab2-angle-slider"
                    type="range"
                    min={90}
                    max={180}
                    step={0.5}
                    value={ab2Angle}
                    onChange={(e) => setAb2Angle(parseFloat(e.target.value))}
                    className="lab-slider w-full"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-500">
                    <span>90° (bent)</span>
                    <span>135°</span>
                    <span>180° (linear)</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex justify-between items-baseline">
                    <label htmlFor="ab3-tilt-slider" className="text-sm font-medium text-slate-700">
                      Pyramidal tilt angle α (below plane)
                    </label>
                    <span className="font-mono font-semibold text-base text-violet-800 tabular-nums">
                      {ab3Tilt.toFixed(0)}°
                    </span>
                  </div>
                  <input
                    id="ab3-tilt-slider"
                    type="range"
                    min={0}
                    max={35}
                    step={1}
                    value={ab3Tilt}
                    onChange={(e) => setAb3Tilt(parseFloat(e.target.value))}
                    className="lab-slider w-full"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-500">
                    <span>0° (planar BF₃)</span>
                    <span>22° (NH₃)</span>
                    <span>35°</span>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="bond-dipole-slider" className="text-sm font-medium text-slate-700">
                    Single bond dipole μ<sub>bond</sub>
                  </label>
                  <span className="font-mono font-semibold text-base text-teal-800 tabular-nums">
                    {bondDipole.toFixed(2)} rel.
                  </span>
                </div>
                <input
                  id="bond-dipole-slider"
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.1}
                  value={bondDipole}
                  onChange={(e) => setBondDipole(parseFloat(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-500">
                  <span>0.5</span>
                  <span>1.5</span>
                  <span>2.5</span>
                </div>
              </div>
            </div>

            {/* Live formula banner */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm">
              <span className="font-mono text-slate-800 tabular-nums">
                {bendType === 'AB2' ? (
                  <>
                    |μ<sub>net</sub>| = 2·μ<sub>bond</sub>·cos(θ/2) = 2·{bondDipole.toFixed(2)}·cos(
                    {(ab2Angle / 2).toFixed(2)}°) ={' '}
                    <strong className="text-violet-800">{ab2.muNetMagnitude.toFixed(3)}</strong>
                  </>
                ) : (
                  <>
                    |μ<sub>net</sub>| = 3·μ<sub>bond</sub>·sin(α) = 3·{bondDipole.toFixed(2)}·sin(
                    {ab3Tilt.toFixed(0)}°) ={' '}
                    <strong className="text-violet-800">{ab3.muNetMagnitude.toFixed(3)}</strong>
                  </>
                )}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold px-2.5 py-1 rounded-md border self-start sm:self-auto ${
                  (bendType === 'AB2' ? ab2.isNonpolar : ab3.isNonpolar)
                    ? 'bg-white border-slate-300 text-slate-700'
                    : 'bg-violet-50 border-violet-300 text-violet-900'
                }`}
              >
                {(bendType === 'AB2' ? ab2.isNonpolar : ab3.isNonpolar) ? (
                  <>
                    <CircleSlash className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>μ_net = 0 (Nonpolar)</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
                    <span>Polar molecule</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Dual Synchronized SVG: Molecule Geometry + Tip-to-Tail Vector Addition */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left SVG: Molecule + bond dipoles + resultant */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                1. Molecular Geometry &amp; Bond Dipoles (+→)
              </h3>
              {bendType === 'AB2' ? (
                <svg
                  viewBox="0 0 320 230"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={`AB2 molecule at ${ab2Angle} degrees showing individual bond dipoles and net dipole magnitude ${ab2.muNetMagnitude.toFixed(3)}`}
                >
                  {(() => {
                    const ax = 160;
                    const ay = 64;
                    const bondLen = 90;
                    const b1x = ax + ab2.b1Pos.x * bondLen;
                    const b1y = ay - ab2.b1Pos.y * bondLen;
                    const b2x = ax + ab2.b2Pos.x * bondLen;
                    const b2y = ay - ab2.b2Pos.y * bondLen;
                    // Dynamically scale arrow length so extreme μ_bond = 2.5 at 90° (|μ_net| = 3.536) never clips
                    const maxGeomExtent = Math.max(2.6, ab2.muNetMagnitude, bondDipole);
                    const arrowScale = Math.min(44, 138 / maxGeomExtent);
                    const netY = ay - ab2.muNet.y * arrowScale;

                    return (
                      <>
                        {/* Bonds */}
                        <line x1={ax} y1={ay} x2={b1x} y2={b1y} stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
                        <line x1={ax} y1={ay} x2={b2x} y2={b2y} stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />

                        {/* Individual bond dipoles (+->) */}
                        {drawDipoleArrow(ax, ay, ax + ab2.mu1.x * arrowScale, ay - ab2.mu1.y * arrowScale, '#0d9488', 2.6, true)}
                        {drawDipoleArrow(ax, ay, ax + ab2.mu2.x * arrowScale, ay - ab2.mu2.y * arrowScale, '#0d9488', 2.6, true)}

                        {/* Resultant net dipole */}
                        {!ab2.isNonpolar ? (
                          <g>
                            {drawDipoleArrow(ax, ay, ax, netY, '#7c3aed', 3.4, true)}
                            <text
                              x={ax + 12}
                              y={Math.min(212, Math.max(ay + 22, netY - 4))}
                              fontSize="11.5"
                              fontWeight="700"
                              fill="#6d28d9"
                            >
                              μ<tspan dy="2.5" fontSize="8">net</tspan>
                            </text>
                          </g>
                        ) : (
                          <g>
                            <rect x="108" y="150" width="104" height="26" rx="6" fill="#f1f5f9" stroke="#cbd5e1" />
                            <text x="160" y="167" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
                              μ<tspan dy="2.5" fontSize="8">net</tspan>
                              <tspan dy="-2.5"> = 0</tspan>
                            </text>
                          </g>
                        )}

                        {/* Atoms */}
                        <circle cx={ax} cy={ay} r="16" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
                        <text x={ax} y={ay + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">A</text>
                        <circle cx={b1x} cy={b1y} r="14.5" fill="#0d9488" stroke="#115e59" strokeWidth="1.5" />
                        <text x={b1x} y={b1y + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">B₁</text>
                        <circle cx={b2x} cy={b2y} r="14.5" fill="#0d9488" stroke="#115e59" strokeWidth="1.5" />
                        <text x={b2x} y={b2y + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">B₂</text>
                      </>
                    );
                  })()}
                </svg>
              ) : (
                <svg
                  viewBox="0 0 320 230"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={`AB3 molecule at pyramidal tilt ${ab3Tilt} degrees showing all three individual bond dipoles and net dipole magnitude ${ab3.muNetMagnitude.toFixed(3)}`}
                >
                  {(() => {
                    const ax = 156;
                    const ay = 68;
                    const rad = (ab3Tilt * Math.PI) / 180;
                    const r = 92;
                    // Slightly tilted 3D-oblique projection (elev = 22°, azimuths 178° front-left, 298° front-right, 58° back-right)
                    // so all 3 B atoms and all 3 individual bond-dipole arrows (+→) are distinct from central μ_net
                    const elev = (22 * Math.PI) / 180;
                    const sinE = Math.sin(elev);
                    const cosE = Math.cos(elev);

                    const projectBond = (azDeg: number, lbl: string, isBack: boolean) => {
                      const az = (azDeg * Math.PI) / 180;
                      const x3 = Math.cos(rad) * Math.cos(az);
                      const y3 = Math.cos(rad) * Math.sin(az); // +y3 goes into screen (back)
                      const z3 = -Math.sin(rad); // -z3 tilts below planar reference
                      const sx = ax + x3 * r;
                      const sy = ay - (z3 * cosE + y3 * sinE) * r;
                      return { sx, sy, lbl, isBack, depth: -y3 };
                    };

                    const bBack = projectBond(58, 'B₃', true);
                    const bLeft = projectBond(178, 'B₁', false);
                    const bRight = projectBond(298, 'B₂', false);

                    // Dynamic scaling for individual bond arrows and resultant μ_net so nothing clips at 35°, μ_bond = 2.5
                    const bondArrowFrac = 0.52 + ((bondDipole - 0.5) / 2.0) * 0.24; // 0.52..0.76 of bond length
                    const maxNetExtent = Math.max(2.6, ab3.muNetMagnitude);
                    const netPxPerMu = Math.min(36, 134 / maxNetExtent);
                    const netEndY = ay + ab3.muNetMagnitude * netPxPerMu;

                    return (
                      <>
                        {/* Horizontal reference plane dashed */}
                        <line x1="28" y1={ay} x2="292" y2={ay} stroke="#cbd5e1" strokeWidth="1.3" strokeDasharray="4 4" />
                        <text x="32" y={ay - 8} fontSize="10" fill="#64748b">planar ref (α = 0°)</text>

                        {/* 1. Back bond B₃ + its distinct foreshortened bond-dipole arrow */}
                        <line
                          x1={ax}
                          y1={ay}
                          x2={bBack.sx}
                          y2={bBack.sy}
                          stroke="#94a3b8"
                          strokeWidth="3"
                          strokeDasharray="4 2.5"
                          strokeLinecap="round"
                        />
                        {drawDipoleArrow(
                          ax,
                          ay,
                          ax + (bBack.sx - ax) * Math.min(0.84, bondArrowFrac + 0.08),
                          ay + (bBack.sy - ay) * Math.min(0.84, bondArrowFrac + 0.08),
                          '#0f766e',
                          2.2,
                          true
                        )}
                        <circle cx={bBack.sx} cy={bBack.sy} r="12.5" fill="#14b8a6" stroke="#115e59" strokeWidth="1.4" />
                        <text x={bBack.sx} y={bBack.sy + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">
                          {bBack.lbl}
                        </text>

                        {/* 2. Front bonds B₁ (left) and B₂ (front-right) */}
                        {[bLeft, bRight].map((b) => (
                          <g key={b.lbl}>
                            <line x1={ax} y1={ay} x2={b.sx} y2={b.sy} stroke="#64748b" strokeWidth="3.8" strokeLinecap="round" />
                            {drawDipoleArrow(
                              ax,
                              ay,
                              ax + (b.sx - ax) * bondArrowFrac,
                              ay + (b.sy - ay) * bondArrowFrac,
                              '#0d9488',
                              2.5,
                              true
                            )}
                          </g>
                        ))}

                        {/* 3. Resultant net dipole straight down symmetry axis */}
                        {!ab3.isNonpolar ? (
                          <g>
                            {drawDipoleArrow(ax, ay, ax, netEndY, '#7c3aed', 3.4, true)}
                            <text
                              x={ax - 12}
                              y={Math.min(216, Math.max(ay + 24, netEndY - 2))}
                              textAnchor="end"
                              fontSize="11.5"
                              fontWeight="700"
                              fill="#6d28d9"
                            >
                              μ<tspan dy="2.5" fontSize="8">net</tspan>
                            </text>
                          </g>
                        ) : (
                          <g>
                            <rect x="104" y="164" width="104" height="26" rx="6" fill="#f1f5f9" stroke="#cbd5e1" />
                            <text x="156" y="181" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
                              μ<tspan dy="2.5" fontSize="8">net</tspan>
                              <tspan dy="-2.5"> = 0</tspan>
                            </text>
                          </g>
                        )}

                        {/* 4. Central atom A and front atoms B₁, B₂ */}
                        <circle cx={ax} cy={ay} r="15.5" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
                        <text x={ax} y={ay + 4} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">A</text>
                        {[bLeft, bRight].map((b) => (
                          <g key={`atom-${b.lbl}`}>
                            <circle cx={b.sx} cy={b.sy} r="13.5" fill="#0d9488" stroke="#115e59" strokeWidth="1.5" />
                            <text x={b.sx} y={b.sy + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">
                              {b.lbl}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              )}
            </div>

            {/* Right SVG: Live Tip-to-Tail Vector Addition Diagram */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                2. Live Tip-to-Tail Vector Addition
              </h3>
              {bendType === 'AB2' ? (
                <svg
                  viewBox="0 0 320 230"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label="Tip-to-tail vector addition of the two AB2 bond dipoles showing the net resultant gap"
                >
                  {(() => {
                    const ox = 160;
                    const oy = 32;
                    // Dynamic scaling guaranteeing generous padding inside 320×230 even at 90°, μ_bond = 2.5 (|μ_net| = 3.536)
                    const availH = 172; // y stays in [32, 204]
                    const availHalfW = 114; // x stays in [46, 274]
                    const maxYExtent = Math.max(2.6, Math.abs(ab2.muNet.y));
                    const maxXExtent = Math.max(1.8, Math.abs(ab2.mu1.x));
                    const s = Math.min(availH / maxYExtent, availHalfW / maxXExtent);

                    // Tip of vector 1
                    const p1x = ox + ab2.mu1.x * s;
                    const p1y = oy - ab2.mu1.y * s;
                    // Tip of vector 1 + vector 2 (returns to x = ox!)
                    const p2x = p1x + ab2.mu2.x * s;
                    const p2y = p1y - ab2.mu2.y * s;

                    return (
                      <>
                        {/* Origin marker */}
                        <circle cx={ox} cy={oy} r="4.5" fill="#0f172a" />
                        <text x={ox + 10} y={oy + 4} fontSize="10.5" fontWeight="600" fill="#475569">
                          Start (0, 0)
                        </text>

                        {/* Vector 1 (start -> p1) */}
                        {drawDipoleArrow(ox, oy, p1x, p1y, '#0d9488', 2.8, false)}
                        <text
                          x={Math.max(14, (ox + p1x) / 2 - 16)}
                          y={Math.max(18, (oy + p1y) / 2 - 6)}
                          fontSize="11"
                          fontWeight="700"
                          fill="#0f766e"
                        >
                          μ₁
                        </text>

                        {/* Vector 2 shifted tip-to-tail (p1 -> p2) */}
                        {drawDipoleArrow(p1x, p1y, p2x, p2y, '#0284c7', 2.8, false)}
                        <text
                          x={Math.max(14, (p1x + p2x) / 2 - 18)}
                          y={Math.min(220, (p1y + p2y) / 2 + 14)}
                          fontSize="11"
                          fontWeight="700"
                          fill="#0369a1"
                        >
                          μ₂
                        </text>

                        {/* Resultant gap (origin -> p2) */}
                        {!ab2.isNonpolar ? (
                          <g>
                            {drawDipoleArrow(ox, oy, p2x, p2y, '#7c3aed', 3.4, false)}
                            <text
                              x={ox + 10}
                              y={Math.min(208, (oy + p2y) / 2 + 4)}
                              fontSize="11.5"
                              fontWeight="700"
                              fill="#6d28d9"
                            >
                              μ<tspan dy="2.5" fontSize="8">net</tspan>
                              <tspan dy="-2.5"> = {ab2.muNetMagnitude.toFixed(3)}</tspan>
                            </text>
                          </g>
                        ) : (
                          <text
                            x="160"
                            y="128"
                            textAnchor="middle"
                            fontSize="11.5"
                            fontWeight="700"
                            fill="#0f766e"
                          >
                            μ₂ returns exactly to Start → μ
                            <tspan dy="2.5" fontSize="8">net</tspan>
                            <tspan dy="-2.5"> = 0!</tspan>
                          </text>
                        )}
                      </>
                    );
                  })()}
                </svg>
              ) : (
                <svg
                  viewBox="0 0 320 230"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label="Tip-to-tail vector addition for AB3 showing the three in-plane components closing an equilateral triangle while axial components add"
                >
                  {(() => {
                    // Left: closed equilateral triangle of in-plane xy components (dynamically scaled)
                    const triCx = 82;
                    const triCy = 114;
                    const side = Math.min(82, Math.max(36, ab3.inPlaneComponent * 32));
                    const triH = side * 0.866;
                    const t0 = { x: triCx - side / 2, y: triCy + triH / 2 - 4 };
                    const t1 = { x: triCx + side / 2, y: triCy + triH / 2 - 4 };
                    const t2 = { x: triCx, y: triCy - triH / 2 - 4 };

                    // Right: dynamic vertical scaling so extreme 35°, μ_bond = 2.5 (|μ_net| = 4.302) stays 100% inside [42, 200]
                    const axX = 204;
                    const axStart = 42;
                    const availAxialH = 158; // leaves 30px margin below bottom arrowhead inside 230 viewBox
                    const totalChainSpan = 3 * ab3.verticalComponentEach;
                    const maxExtent = Math.max(2.6, Math.abs(ab3.muNetMagnitude), totalChainSpan);
                    const pxPerMu = availAxialH / maxExtent;
                    const stepY = Math.max(0, ab3.verticalComponentEach * pxPerMu);
                    const totalY = 3 * stepY;

                    return (
                      <>
                        {/* Left: closed triangle of in-plane xy components */}
                        <text x={triCx} y="22" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
                          In-plane xy sum = 0
                        </text>
                        {drawDipoleArrow(t0.x, t0.y, t1.x, t1.y, '#0d9488', 2.4, false)}
                        {drawDipoleArrow(t1.x, t1.y, t2.x, t2.y, '#0284c7', 2.4, false)}
                        {drawDipoleArrow(t2.x, t2.y, t0.x, t0.y, '#0f766e', 2.4, false)}
                        <text x={triCx} y="176" textAnchor="middle" fontSize="10" fill="#64748b">
                          Closed triangle (120°)
                        </text>

                        <line x1="164" y1="22" x2="164" y2="210" stroke="#e2e8f0" strokeWidth="1.2" />

                        {/* Right: 3 axial vertical components stacking tip-to-tail */}
                        <text x="242" y="22" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#6d28d9">
                          Axial z sum = 3·μ·sin(α)
                        </text>
                        <circle cx={axX} cy={axStart} r="4" fill="#0f172a" />
                        {ab3.isNonpolar ? (
                          <text x="242" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                            α = 0° → all 3 z-parts = 0
                          </text>
                        ) : (
                          <>
                            {drawDipoleArrow(axX, axStart, axX, axStart + stepY, '#0d9488', 2.4, false)}
                            {drawDipoleArrow(axX, axStart + stepY, axX, axStart + 2 * stepY, '#0284c7', 2.4, false)}
                            {drawDipoleArrow(axX, axStart + 2 * stepY, axX, axStart + totalY, '#0f766e', 2.4, false)}
                            {drawDipoleArrow(axX + 24, axStart, axX + 24, axStart + totalY, '#7c3aed', 3.4, false)}
                            <text
                              x={axX + 34}
                              y={Math.min(204, axStart + totalY / 2 + 4)}
                              fontSize="11"
                              fontWeight="700"
                              fill="#6d28d9"
                            >
                              {ab3.muNetMagnitude.toFixed(3)}
                            </text>
                            <text
                              x="242"
                              y="218"
                              textAnchor="middle"
                              fontSize="9.5"
                              fill="#64748b"
                            >
                              3 × {ab3.verticalComponentEach.toFixed(2)} = {ab3.muNetMagnitude.toFixed(3)}
                            </text>
                          </>
                        )}
                      </>
                    );
                  })()}
                </svg>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* Mode B: Substitution Series */
        <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
          <div
            role="group"
            aria-label="Choose substitution series scaffold"
            className="flex flex-wrap gap-2"
          >
            {(
              [
                { id: 'alkene', label: 'Planar Alkene (C₂H₂Cl₂)' },
                { id: 'trigonal', label: 'Trigonal Planar (BF₃₋ₖClₖ)' },
                { id: 'methane', label: 'Tetrahedral Series (CH₄₋ₖClₖ)' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={scaffold === s.id}
                onClick={() => setScaffold(s.id)}
                className={`min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                  scaffold === s.id
                    ? 'bg-violet-700 text-white border-violet-700'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {scaffold === 'alkene' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <svg
                  viewBox="0 0 320 220"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={`${alkeneIsomer}-1,2-dichloroethene dipole vector diagram`}
                >
                  {/* C=C double bond */}
                  <line x1="126" y1="106" x2="194" y2="106" stroke="#475569" strokeWidth="3" />
                  <line x1="126" y1="114" x2="194" y2="114" stroke="#475569" strokeWidth="3" />
                  {/* Left bonds */}
                  <line x1="126" y1="110" x2="80" y2="54" stroke="#64748b" strokeWidth="2.5" />
                  <line x1="126" y1="110" x2="80" y2="166" stroke="#64748b" strokeWidth="2.5" />
                  {/* Right bonds */}
                  <line x1="194" y1="110" x2="240" y2="54" stroke="#64748b" strokeWidth="2.5" />
                  <line x1="194" y1="110" x2="240" y2="166" stroke="#64748b" strokeWidth="2.5" />

                  {/* C-Cl dipole arrows */}
                  {drawDipoleArrow(126, 110, 92, 68, '#0d9488', 2.8, true)}
                  {alkeneIsomer === 'cis'
                    ? drawDipoleArrow(194, 110, 228, 68, '#0d9488', 2.8, true)
                    : drawDipoleArrow(194, 110, 228, 152, '#0d9488', 2.8, true)}

                  {/* Net resultant arrow */}
                  {alkeneIsomer === 'cis' ? (
                    <g>
                      {drawDipoleArrow(160, 146, 160, 40, '#7c3aed', 3.4, true)}
                      <text x="170" y="54" fontSize="11.5" fontWeight="700" fill="#6d28d9">
                        μ_net (+y)
                      </text>
                    </g>
                  ) : (
                    <g>
                      <rect x="92" y="182" width="136" height="24" rx="6" fill="#ffffff" stroke="#cbd5e1" />
                      <text x="160" y="198" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                        μ_net = 0 (exact cancel)
                      </text>
                    </g>
                  )}

                  {/* Atoms */}
                  <circle cx="126" cy="110" r="13" fill="#334155" />
                  <text x="126" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">C</text>
                  <circle cx="194" cy="110" r="13" fill="#334155" />
                  <text x="194" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">C</text>

                  {/* Left top Cl, Left bottom H */}
                  <circle cx="80" cy="54" r="15" fill="#059669" />
                  <text x="80" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">Cl</text>
                  <circle cx="80" cy="166" r="12" fill="#fff" stroke="#475569" strokeWidth="1.5" />
                  <text x="80" y="170" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">H</text>

                  {/* Right top & bottom swapped by cis/trans */}
                  <circle cx="240" cy="54" r={alkeneIsomer === 'cis' ? 15 : 12} fill={alkeneIsomer === 'cis' ? '#059669' : '#fff'} stroke="#475569" strokeWidth={alkeneIsomer === 'cis' ? 0 : 1.5} />
                  <text x="240" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill={alkeneIsomer === 'cis' ? '#fff' : '#0f172a'}>
                    {alkeneIsomer === 'cis' ? 'Cl' : 'H'}
                  </text>
                  <circle cx="240" cy="166" r={alkeneIsomer === 'trans' ? 15 : 12} fill={alkeneIsomer === 'trans' ? '#059669' : '#fff'} stroke="#475569" strokeWidth={alkeneIsomer === 'trans' ? 0 : 1.5} />
                  <text x="240" y="170" textAnchor="middle" fontSize="11" fontWeight="700" fill={alkeneIsomer === 'trans' ? '#fff' : '#0f172a'}>
                    {alkeneIsomer === 'trans' ? 'Cl' : 'H'}
                  </text>
                </svg>
              </div>

              <div className="space-y-4">
                <div className="flex gap-2">
                  {(['cis', 'trans'] as const).map((iso) => (
                    <button
                      key={iso}
                      type="button"
                      aria-pressed={alkeneIsomer === iso}
                      onClick={() => setAlkeneIsomer(iso)}
                      className={`flex-1 min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg border cursor-pointer ${
                        alkeneIsomer === iso
                          ? 'bg-violet-700 text-white border-violet-700'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {iso === 'cis' ? 'cis-1,2-C₂H₂Cl₂ (C₂ᵥ)' : 'trans-1,2-C₂H₂Cl₂ (C₂ₕ)'}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {alkeneIsomer === 'cis'
                    ? 'In cis-1,2-dichloroethene (C₂ᵥ), both C–Cl dipoles point toward the +y side, so their x components cancel while their y components reinforce (polar, exp. μ ≈ 1.90 D).'
                    : 'In trans-1,2-dichloroethene (C₂ₕ), the two C–Cl dipoles point in exact opposite directions through the inversion center i, cancelling identically (μ = 0 D).'}
                </p>
              </div>
            </div>
          )}

          {scaffold === 'trigonal' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <svg
                  viewBox="0 0 320 230"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={`Trigonal planar ${trig.formula} dipole cancellation diagram`}
                >
                  {(() => {
                    const cx = 160;
                    const cy = 122;
                    const r = 74;
                    const angles = [90, 210, 330];
                    return (
                      <>
                        {angles.map((deg, i) => {
                          const rad = (deg * Math.PI) / 180;
                          const sx = cx + r * Math.cos(rad);
                          const sy = cy - r * Math.sin(rad);
                          const el = trig.substituents[i];
                          return (
                            <g key={i}>
                              <line x1={cx} y1={cy} x2={sx} y2={sy} stroke="#94a3b8" strokeWidth="3.2" />
                              {drawDipoleArrow(
                                cx,
                                cy,
                                cx + (el === 'F' ? 54 : 38) * Math.cos(rad),
                                cy - (el === 'F' ? 54 : 38) * Math.sin(rad),
                                el === 'F' ? '#0d9488' : '#059669',
                                2.4,
                                true
                              )}
                              <circle
                                cx={sx}
                                cy={sy}
                                r={el === 'Cl' ? 16 : 14}
                                fill={el === 'F' ? '#0d9488' : '#059669'}
                                stroke="#064e3b"
                                strokeWidth="1.5"
                              />
                              <text x={sx} y={sy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                                {el}
                              </text>
                            </g>
                          );
                        })}

                        {trig.isPolar &&
                          drawDipoleArrow(
                            cx,
                            cy,
                            cx + trig.netVector2D.x * 58,
                            cy - trig.netVector2D.y * 58,
                            '#7c3aed',
                            3.4,
                            false
                          )}

                        <circle cx={cx} cy={cy} r="15" fill="#d97706" stroke="#92400e" strokeWidth="1.5" />
                        <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">
                          B
                        </text>
                      </>
                    );
                  })()}
                </svg>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {trig.formula} ({trig.pointGroup})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Tap any site to swap F ↔ Cl and watch symmetry break and restore:
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleTrigAt(i)}
                      className="min-h-[44px] px-3 py-2 text-sm font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                    >
                      Site {i + 1}: <span className="text-teal-800">{trigSubs[i]}</span>
                    </button>
                  ))}
                </div>

                <div
                  className={`rounded-lg border p-3.5 text-sm ${
                    trig.isPolar
                      ? 'bg-violet-50 border-violet-200 text-violet-950'
                      : 'bg-teal-50 border-teal-200 text-teal-950'
                  }`}
                >
                  {trig.isPolar
                    ? `Polar (${trig.pointGroup}): Unequal B–F vs. B–Cl bond dipoles leave a net dipole of ${trig.idealNetDeltaMu.toFixed(
                        2
                      )} × Δμ.`
                    : `Nonpolar (${trig.pointGroup}, μ = 0): Three identical outer bonds at 120° cancel identically.`}
                </div>
              </div>
            </div>
          )}

          {scaffold === 'methane' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Select chloromethane substitution step">
                {METHANE_SERIES_ALL.map((item) => (
                  <button
                    key={item.formula}
                    type="button"
                    aria-pressed={methaneCl === item.clCount}
                    onClick={() => setMethaneCl(item.clCount)}
                    className={`min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border cursor-pointer ${
                      methaneCl === item.clCount
                        ? 'bg-violet-700 text-white border-violet-700'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.formula}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5">
                  <Methane3DVectorViewer entry={methaneEntry} />
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-600">
                          <th className="py-2 pr-2 font-semibold">Molecule</th>
                          <th className="py-2 px-2 font-semibold">Group</th>
                          <th className="py-2 px-2 text-right font-semibold">Ideal vector sum</th>
                          <th className="py-2 pl-2 text-right font-semibold">Experimental μ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {METHANE_SERIES_ALL.map((row) => {
                          const active = row.clCount === methaneCl;
                          return (
                            <tr
                              key={row.formula}
                              className={active ? 'bg-violet-50/80 font-semibold' : ''}
                            >
                              <td className="py-2 pr-2 font-sans text-slate-900">{row.formula}</td>
                              <td className="py-2 px-2 text-slate-600">{row.pointGroup.replace('_', '')}</td>
                              <td className="py-2 px-2 text-right text-violet-900">
                                {row.idealDeltaMu.toFixed(2)} × Δμ
                              </td>
                              <td className="py-2 pl-2 text-right text-teal-900">
                                {row.experimentalLabel}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Experimental gas-phase dipole moments:{' '}
                    <a
                      href="https://cccbdb.nist.gov/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-slate-300 hover:text-slate-800"
                    >
                      NIST CCCBDB
                    </a>{' '}
                    (CH₂Cl₂ CAS 75-09-2: 1.62 ± 0.02 D).
                  </p>

                  <p className="text-xs sm:text-sm text-slate-700 bg-amber-50/80 border border-amber-200 rounded-lg p-3 leading-relaxed">
                    <strong>Model vs. reality:</strong> Pure tetrahedral vector addition predicts{' '}
                    <span className="font-mono">CH₂Cl₂ (1.15 Δμ) &gt; CH₃Cl (1.00 Δμ)</span>, yet
                    experimentally <strong>CH₃Cl (1.87 D)</strong> is slightly higher than{' '}
                    <strong>CH₂Cl₂ (1.62 ± 0.02 D)</strong> because mutual induction among multiple
                    Cl atoms and Cl–C–Cl angle widening reduce the effective C–Cl bond dipole!
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Always-accessible Scientific Reality Card */}
      <RealityCardNh3Nf3Co />
    </div>
  );
}
