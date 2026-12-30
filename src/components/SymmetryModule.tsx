import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Move3d,
  Info,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  add3,
  planeBasis,
  projectOrthographic,
  scale3,
  type CameraAngles,
  type Vec3,
} from '../chemistry/geometry3d';
import {
  ELEMENT_VISUALS,
  SYMMETRY_MOLECULES,
  SYMMETRY_MOLECULE_MAP,
  applyElementAnimation,
  type SymmetryElementSpec,
  type SymmetryMoleculeId,
  type SymmetryMoleculeSpec,
} from '../chemistry/symmetryModel';
import { ChemText } from './ChemText';

const ELEMENT_STYLES: Record<
  SymmetryElementSpec['color'],
  { stroke: string; fill: string; chipActive: string }
> = {
  indigo: {
    stroke: '#4f46e5',
    fill: 'rgba(79, 70, 229, 0.16)',
    chipActive: 'bg-indigo-50 border-indigo-500 text-indigo-950',
  },
  teal: {
    stroke: '#0d9488',
    fill: 'rgba(13, 148, 136, 0.15)',
    chipActive: 'bg-teal-50 border-teal-500 text-teal-950',
  },
  violet: {
    stroke: '#7c3aed',
    fill: 'rgba(124, 58, 237, 0.14)',
    chipActive: 'bg-violet-50 border-violet-500 text-violet-950',
  },
  amber: {
    stroke: '#d97706',
    fill: 'rgba(217, 119, 6, 0.22)',
    chipActive: 'bg-amber-50 border-amber-500 text-amber-950',
  },
};

function formatPointGroup(pg: string) {
  switch (pg) {
    case 'T_d':
      return (
        <>
          T<sub>d</sub>
        </>
      );
    case 'O_h':
      return (
        <>
          O<sub>h</sub>
        </>
      );
    case 'D_∞h':
      return (
        <>
          D<sub>∞h</sub>
        </>
      );
    default:
      return <>{pg}</>;
  }
}

interface DrawItem {
  key: string;
  depth: number;
  render: () => ReactNode;
}

function Molecule3DSymmetryViewport({
  molecule,
  camera,
  onChangeCamera,
  activeElement,
  animProgress,
}: {
  molecule: SymmetryMoleculeSpec;
  camera: CameraAngles;
  onChangeCamera: (next: CameraAngles) => void;
  activeElement: SymmetryElementSpec | null;
  animProgress: number;
}) {
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const width = 440;
  const height = 340;
  const cx = width / 2;
  const cy = height / 2;
  const scale = 86;

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: camera.yaw,
      pitch: camera.pitch,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const nextYaw = dragRef.current.yaw + dx * 0.012;
    const nextPitch = Math.max(
      -Math.PI / 2 + 0.05,
      Math.min(Math.PI / 2 - 0.05, dragRef.current.pitch + dy * 0.012)
    );
    onChangeCamera({ yaw: nextYaw, pitch: nextPitch });
  };

  const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
      dragRef.current = null;
    }
  };

  // Compute current (animated) positions + ghost starting positions when animProgress > 0
  const currentPosMap = new Map<string, Vec3>();
  const startProjMap = new Map<string, ReturnType<typeof projectOrthographic>>();
  const currProjMap = new Map<string, ReturnType<typeof projectOrthographic>>();

  for (const atom of molecule.atoms) {
    const animated =
      activeElement && animProgress > 0
        ? applyElementAnimation(atom.pos, activeElement, animProgress)
        : atom.pos;
    currentPosMap.set(atom.id, animated);
    startProjMap.set(atom.id, projectOrthographic(atom.pos, camera, cx, cy, scale));
    currProjMap.set(atom.id, projectOrthographic(animated, camera, cx, cy, scale));
  }

  // Painter's algorithm draw list
  const items: DrawItem[] = [];

  // 1. Ghost rings at starting positions when animating
  if (activeElement && animProgress > 0.01) {
    for (const atom of molecule.atoms) {
      const sp = startProjMap.get(atom.id)!;
      const vis = ELEMENT_VISUALS[atom.element];
      items.push({
        key: `ghost-${atom.id}`,
        depth: sp.depth - 0.05,
        render: () => (
          <g key={`ghost-${atom.id}`} opacity="0.65">
            <circle
              cx={sp.sx}
              cy={sp.sy}
              r={vis.radius * 0.86}
              fill="none"
              stroke="#64748b"
              strokeWidth="1.6"
              strokeDasharray="3 3"
            />
          </g>
        ),
      });
    }
  }

  // 2. Active symmetry element geometry
  if (activeElement) {
    const style = ELEMENT_STYLES[activeElement.color];
    if (activeElement.kind === 'plane' && activeElement.normal) {
      const half = activeElement.planeSize ?? 1.8;
      const { u, v } = planeBasis(activeElement.normal);
      const corners = [
        add3(scale3(u, -half), scale3(v, -half)),
        add3(scale3(u, half), scale3(v, -half)),
        add3(scale3(u, half), scale3(v, half)),
        add3(scale3(u, -half), scale3(v, half)),
      ].map((c) => projectOrthographic(c, camera, cx, cy, scale));
      const avgDepth = corners.reduce((acc, c) => acc + c.depth, 0) / 4;

      items.push({
        key: `el-plane-${activeElement.id}`,
        depth: avgDepth - 0.02,
        render: () => (
          <polygon
            key={`el-plane-${activeElement.id}`}
            points={corners.map((c) => `${c.sx.toFixed(1)},${c.sy.toFixed(1)}`).join(' ')}
            fill={style.fill}
            stroke={style.stroke}
            strokeWidth="1.6"
            strokeDasharray="5 3"
          />
        ),
      });
    } else if (activeElement.kind === 'axis' && activeElement.axis) {
      const p1 = projectOrthographic(scale3(activeElement.axis, -2.05), camera, cx, cy, scale);
      const p2 = projectOrthographic(scale3(activeElement.axis, 2.05), camera, cx, cy, scale);
      items.push({
        key: `el-axis-${activeElement.id}`,
        depth: (p1.depth + p2.depth) / 2,
        render: () => (
          <g key={`el-axis-${activeElement.id}`}>
            <line
              x1={p1.sx}
              y1={p1.sy}
              x2={p2.sx}
              y2={p2.sy}
              stroke={style.stroke}
              strokeWidth="2.4"
              strokeDasharray="7 4"
              strokeLinecap="round"
            />
            <circle cx={p2.sx} cy={p2.sy} r="3.5" fill={style.stroke} />
          </g>
        ),
      });
    } else if (activeElement.kind === 'inversion') {
      const orig = projectOrthographic({ x: 0, y: 0, z: 0 }, camera, cx, cy, scale);
      items.push({
        key: `el-inv-${activeElement.id}`,
        depth: orig.depth + 0.15,
        render: () => (
          <g key={`el-inv-${activeElement.id}`}>
            <circle
              cx={orig.sx}
              cy={orig.sy}
              r="11"
              fill={style.fill}
              stroke={style.stroke}
              strokeWidth="2"
            />
            <circle cx={orig.sx} cy={orig.sy} r="4" fill={style.stroke} />
            <text
              x={orig.sx + 15}
              y={orig.sy - 8}
              fontSize="12"
              fontWeight="700"
              fontStyle="italic"
              fill="#b45309"
            >
              i
            </text>
          </g>
        ),
      });
    }
  }

  // 3. Tapered bonds
  for (const bond of molecule.bonds) {
    const pA = currProjMap.get(bond.from)!;
    const pB = currProjMap.get(bond.to)!;
    const avgDepth = (pA.depth + pB.depth) / 2;
    const dx = pB.sx - pA.sx;
    const dy = pB.sy - pA.sy;
    const dist2d = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist2d;
    const ny = dx / dist2d;

    items.push({
      key: `bond-${bond.from}-${bond.to}`,
      depth: avgDepth - 0.01,
      render: () =>
        bond.order === 2 ? (
          <g key={`bond-${bond.from}-${bond.to}`} stroke="#475569" strokeWidth="3.2" strokeLinecap="round">
            <line
              x1={pA.sx + nx * 3.8}
              y1={pA.sy + ny * 3.8}
              x2={pB.sx + nx * 3.8}
              y2={pB.sy + ny * 3.8}
            />
            <line
              x1={pA.sx - nx * 3.8}
              y1={pA.sy - ny * 3.8}
              x2={pB.sx - nx * 3.8}
              y2={pB.sy - ny * 3.8}
            />
          </g>
        ) : (
          <line
            key={`bond-${bond.from}-${bond.to}`}
            x1={pA.sx}
            y1={pA.sy}
            x2={pB.sx}
            y2={pB.sy}
            stroke="#64748b"
            strokeWidth={Math.max(3.5, 5.2 + avgDepth * 0.7)}
            strokeLinecap="round"
          />
        ),
    });
  }

  // 4. Depth-sorted shaded 3D atom spheres with tracking labels
  for (const atom of molecule.atoms) {
    const proj = currProjMap.get(atom.id)!;
    const vis = ELEMENT_VISUALS[atom.element];
    const r = vis.radius * (1 + proj.depth * 0.045);

    items.push({
      key: `atom-${atom.id}`,
      depth: proj.depth,
      render: () => (
        <g key={`atom-${atom.id}`}>
          <circle
            cx={proj.sx}
            cy={proj.sy}
            r={Math.max(9, r)}
            fill={`url(#grad-${atom.element})`}
            stroke={vis.stroke}
            strokeWidth="1.5"
          />
          <text
            x={proj.sx}
            y={proj.sy + 4}
            textAnchor="middle"
            fontSize={atom.element === 'H' ? '10' : '11'}
            fontWeight="700"
            fill={vis.textColor}
            stroke={vis.textColor === '#ffffff' ? '#0f172a' : 'none'}
            strokeWidth={vis.textColor === '#ffffff' ? '2.2' : '0'}
            strokeOpacity="0.4"
            paintOrder="stroke"
            pointerEvents="none"
          >
            {atom.label}
          </text>
        </g>
      ),
    });
  }

  items.sort((a, b) => a.depth - b.depth);

  const angleDiff = (a: number, b: number) =>
    Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const isPrincipalAxisAligned =
    angleDiff(camera.yaw, molecule.principalAxisView.yaw) < 0.04 &&
    Math.abs(camera.pitch - molecule.principalAxisView.pitch) < 0.04;

  return (
    <div className="relative bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-white/85 backdrop-blur-xs border border-slate-200/80 rounded-md px-2.5 py-1">
        <Move3d className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
        <span>Drag to orbit 3D</span>
      </div>
      {isPrincipalAxisAligned && (
        <div
          role="status"
          className="absolute top-3 right-3 z-10 pointer-events-none text-[11px] font-semibold text-violet-900 bg-violet-50/95 backdrop-blur-xs border border-violet-300 rounded-md px-2.5 py-1"
        >
          <ChemText text={molecule.principalAxisView.badgeLabel} />
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
        className="w-full h-[300px] sm:h-[340px] block cursor-grab active:cursor-grabbing select-none"
        role="img"
        aria-label={`Interactive 3D molecular viewer for ${molecule.name} (${molecule.formula}). Drag to rotate in 3D.`}
      >
        <defs>
          {(Object.keys(ELEMENT_VISUALS) as Array<keyof typeof ELEMENT_VISUALS>).map((el) => {
            const v = ELEMENT_VISUALS[el];
            return (
              <radialGradient key={el} id={`grad-${el}`} cx="35%" cy="30%" r="68%">
                <stop offset="0%" stopColor={v.highlight} />
                <stop offset="100%" stopColor={v.fill} />
              </radialGradient>
            );
          })}
        </defs>

        {items.map((item) => item.render())}
      </svg>
    </div>
  );
}

export function SymmetryModule() {
  const [molId, setMolId] = useState<SymmetryMoleculeId>('H2O');
  const [camera, setCamera] = useState<CameraAngles>(CAMERA_PRESETS.iso);
  const [selectedElId, setSelectedElId] = useState<string | null>('C2z');
  const [animProgress, setAnimProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hidePointGroup, setHidePointGroup] = useState<boolean>(false);

  const molecule = SYMMETRY_MOLECULE_MAP[molId];
  const activeElement =
    molecule.elements.find((e) => e.id === selectedElId) ?? null;

  // Smooth animation loop when Play is active
  useEffect(() => {
    if (!isPlaying || !activeElement) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setAnimProgress((prev) => {
        const next = prev + dt * 0.72;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, activeElement]);

  const handleSelectMolecule = (nextId: SymmetryMoleculeId) => {
    setMolId(nextId);
    const nextMol = SYMMETRY_MOLECULE_MAP[nextId];
    setSelectedElId(nextMol.elements[0]?.id ?? null);
    setAnimProgress(0);
    setIsPlaying(false);
    setCamera(CAMERA_PRESETS.iso);
  };

  const handleToggleElement = (elId: string) => {
    setIsPlaying(false);
    setAnimProgress(0);
    setSelectedElId((prev) => (prev === elId ? null : elId));
  };

  const handlePlayToggle = () => {
    if (!activeElement) return;
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (animProgress >= 0.99) {
        setAnimProgress(0);
      }
      setIsPlaying(true);
    }
  };

  return (
    <div
      id="panel-symmetry"
      role="tabpanel"
      aria-labelledby="desktop-tab-symmetry"
      className="space-y-5"
    >
      {/* Header + 10-Molecule Curated Gallery */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Module 3 · 3D Point Groups (L24)</p>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Interactive 3D Point-Group Explorer
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Orbit 10 exact 3D molecules, overlay valid symmetry elements, animate operations with atom tracking labels, and follow the L24 flowchart.
            </p>
          </div>

          <button
            type="button"
            aria-pressed={hidePointGroup}
            onClick={() => setHidePointGroup((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 self-start min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              hidePointGroup
                ? 'bg-violet-50 border-violet-500 text-violet-900'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {hidePointGroup ? (
              <Eye className="w-4 h-4" aria-hidden="true" />
            ) : (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{hidePointGroup ? 'Reveal point group' : 'Hide point group (Self-test)'}</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Select 3D molecule from gallery"
          className="flex flex-wrap gap-2 pt-3 border-t border-slate-100"
        >
          {SYMMETRY_MOLECULES.map((m) => {
            const active = m.id === molId;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectMolecule(m.id)}
                className={`min-h-[44px] px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border cursor-pointer ${
                  active
                    ? 'bg-violet-700 text-white border-violet-700 shadow-xs'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{m.formula}</span>
                {!hidePointGroup && (
                  <span
                    className={`ml-1.5 font-mono text-[11px] font-normal ${
                      active ? 'text-violet-100' : 'text-slate-500'
                    }`}
                  >
                    <ChemText text={m.pointGroup} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Zone 3D Stage + Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: 3D Viewport + Camera Presets + Animation Controls */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                {molecule.formula} · {molecule.name}
              </h3>
              <p className="text-xs text-slate-500">{molecule.geometryName}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Point group</span>
              <span className="font-mono font-semibold text-base text-violet-800">
                {hidePointGroup ? '??? (Hidden)' : formatPointGroup(molecule.pointGroup)}
              </span>
            </div>
          </div>

          <Molecule3DSymmetryViewport
            molecule={molecule}
            camera={camera}
            onChangeCamera={setCamera}
            activeElement={activeElement}
            animProgress={animProgress}
          />

          {/* Camera preset buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 mr-1">Camera:</span>
            <button
              type="button"
              onClick={() => setCamera(CAMERA_PRESETS.iso)}
              className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              3D
            </button>
            <button
              type="button"
              onClick={() =>
                setCamera({
                  yaw: molecule.principalAxisView.yaw,
                  pitch: molecule.principalAxisView.pitch,
                })
              }
              className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-semibold text-violet-900 bg-violet-50 hover:bg-violet-100 border border-violet-300 rounded-lg transition-colors cursor-pointer"
            >
              <ChemText text={molecule.principalAxisView.shortLabel} />{' '}
              <span className="font-normal text-violet-700">(Principal axis)</span>
            </button>
            <button
              type="button"
              onClick={() => setCamera(CAMERA_PRESETS.side)}
              className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Side
            </button>
            <button
              type="button"
              onClick={() => {
                setCamera(CAMERA_PRESETS.iso);
                setAnimProgress(0);
                setIsPlaying(false);
              }}
              className="inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {/* Symmetry element toggle chips */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">
              Valid symmetry elements for {molecule.formula}:
            </p>
            <div className="flex flex-wrap gap-2">
              {molecule.elements.map((el) => {
                const active = el.id === selectedElId;
                const st = ELEMENT_STYLES[el.color];
                return (
                  <button
                    key={el.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleElement(el.id)}
                    className={`min-h-[42px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? `${st.chipActive} font-semibold shadow-xs`
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {active ? (
                      <ChemText text={el.shortLabel} />
                    ) : (
                      <ChemText text={el.shortLabel} />
                    )}
                  </button>
                );
              })}
            </div>

            {activeElement && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-900">
                      <ChemText text={activeElement.label} />
                    </p>
                    <p className="text-xs text-slate-600">
                      <ChemText text={activeElement.description} />
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handlePlayToggle}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Animate Operation</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setAnimProgress(0);
                      }}
                      className="min-h-[42px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Scrub slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-600 tabular-nums">
                    <label htmlFor="sym-anim-scrub">Operation progress (dashed ghost = start)</label>
                    <span>
                      {activeElement.kind === 'axis'
                        ? `${Math.round(animProgress * (activeElement.angleDeg ?? 180))}° / ${
                            activeElement.angleDeg ?? 180
                          }°`
                        : `${Math.round(animProgress * 100)}%`}
                    </span>
                  </div>
                  <input
                    id="sym-anim-scrub"
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={animProgress}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setAnimProgress(parseFloat(e.target.value));
                    }}
                    className="lab-slider w-full"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: L24 Flowchart Trail + Dipole Invariance Verdict */}
        <div className="lg:col-span-5 space-y-4">
          {/* L24 Flowchart */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-semibold text-slate-900">
              L24 Point-Group Flowchart Trail
            </h3>
            {hidePointGroup ? (
              <div className="bg-violet-50/70 border border-violet-200 rounded-lg p-3.5 text-xs sm:text-sm text-violet-950 space-y-1">
                <p className="font-semibold">Self-test mode active</p>
                <p>
                  Rotate {molecule.formula} and test its symmetry elements to deduce the point
                  group yourself, then click <strong>Reveal point group</strong> above to check the
                  flowchart path.
                </p>
              </div>
            ) : (
              <ol className="space-y-2">
                {molecule.flowchart.map((step, i) => (
                  <li
                    key={i}
                    className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 text-xs sm:text-sm flex flex-col gap-0.5"
                  >
                    <span className="text-slate-500">
                      {i + 1}. <ChemText text={step.question} />
                    </span>
                    <span className="font-semibold text-slate-900">
                      <ChemText text={step.answer} />
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Symmetry & Dipole Verdict */}
          <div
            className={`rounded-xl border p-4 sm:p-5 space-y-2 ${
              molecule.dipoleAllowed
                ? 'bg-teal-50/80 border-teal-200 text-teal-950'
                : 'bg-slate-100/90 border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm sm:text-base">
              {molecule.dipoleAllowed ? (
                <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-5 h-5 text-slate-600 shrink-0" aria-hidden="true" />
              )}
              <span>
                {molecule.dipoleAllowed
                  ? 'Permanent Dipole Allowed by Symmetry'
                  : 'Permanent Dipole Forbidden (μ = 0)'}
              </span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-800">
              <ChemText text={molecule.dipoleVerdict} />
            </p>
          </div>

          <div className="bg-slate-100/70 border border-slate-200 rounded-xl p-3.5 flex items-start gap-2 text-xs text-slate-700">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Point-group selection rules apply to idealized static equilibrium geometries. Symmetry
              identifies zero components and allowed axes, never the numeric Debye magnitude.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
