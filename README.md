# UE 04 · Bonding & Symmetry Studio

Interactive visual laboratory and transfer studio for **Physical Chemistry II (UE 04 – Bonding & Symmetry)**, Bachelor Applied Chemistry, FH IMC Krems.

## Modules & Deep-Link Hash Routes

1. **MO Studio (`#mo`, default)** — Period 2 homonuclear (`Li₂`–`Ne₂`), ions (`B₂⁺`, `C₂²⁻`, `N₂⁺`, `O₂⁺`, `O₂⁻`, `O₂²⁻`), heteronuclear (`CO`, `NO`), interactive `2s–2p` mixing switch, side-by-side comparison, and `Build It Yourself` Aufbau/Pauli/Hund filling checks.
2. **Frost Circle (`#frost`)** — Universal vertex-down Frost circle (`n = 3–10`, `0–2n` π electrons), exact Hückel energies `E_m = α + 2β cos(2πm/n)` in `deg`, structural reality gate (`sp³` loop break), and conformational notes (`C₈H₈` tub geometry).
3. **3D Symmetry (`#symmetry`)** — Zero-dependency orthographic 3D point-group explorer for 10 molecules (`H₂O`, `cis/trans-1,2-C₂H₂Cl₂`, `PF₃`, `BCl₃`, `C₂H₄`, `XeF₄`, `CH₄`, `SF₆`, `CO₂`), animated symmetry operations, L24 flowchart trail, self-test mode, and dipole-invariance check.
4. **Polarity Studio (`#polarity`)** — Synchronized bendable `AB₂`/`AB₃` geometry + tip-to-tail vector addition, planar/trigonal/3D tetrahedral (`CH₄₋ₖClₖ`) substitution series comparing ideal sums against experimental dipoles, plus `NH₃`/`NF₃` and `CO` lone-pair notes.
5. **Spin Competition (`#spin`)** — Octahedral `d⁴`, `d⁵`, `d⁷` crystal-field `Δₒ / P` crossover explorer with synchronized high-spin vs low-spin diagrams, LFSE/pairing energetics, and model assumptions.

## Architecture

- `src/chemistry/` — Pure, deterministic TypeScript physics/chemistry models (`formatting.ts`, `moModel.ts`, `frostModel.ts`, `geometry3d.ts`, `symmetryModel.ts`, `polarityModel.ts`, `spinModel.ts`) and unit tests (`studio.test.ts`).
- `src/components/` — Modular React UI (`LabHeader.tsx`, `ModuleNav.tsx`, `MoModule.tsx`, `FrostModule.tsx`, `SymmetryModule.tsx`, `PolarityModule.tsx`, `SpinModule.tsx`).
- Static Vite build with `base: './'`, zero backend dependencies, and zero external API calls.

## Development & Verification

```bash
npm run dev
npm run lint
npm run build
npx tsx --test src/chemistry/studio.test.ts
```
