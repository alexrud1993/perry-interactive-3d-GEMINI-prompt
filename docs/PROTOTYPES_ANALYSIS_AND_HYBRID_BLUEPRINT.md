# Prototypes Technical Analysis, Brand Lock & Hybrid Blueprint

Date: 2026-12-13  
Source archives inspected in `C:\Users\alexr\Downloads`:
1. `grain-drying-complex-visualization.zip` (**P1**)
2. `grain-drying-complex-visualization-STEP5.zip` (**P2**)
3. `grain-drying-complex-visualization_oai63astr_m.zip` (**P3**)
4. `interactive-grain-dryer-cutaway_g4ch.zip` (**P4**)
5. `interactive-grain-dryer-cutaway_#2.zip` (**P5**)

---

## 1. Official Brand Lock (Perry & Antekstroy)

- **Official Perry Logo:** `public/branding/perry-logo.png` ("PERRY ENGINEERING EXCELLENCE" — yellow square accent, navy blue `PERRY` & `EXCELLENCE`, crimson `ENGINEERING`)
- **Official Antekstroy Logo:** `public/branding/antekstroy-logo.png` ("АНТЕКСТРОЙ" — architectural slate gray `АНТЕК` + deep burgundy `СТРОЙ`)
- **Official Ukrainian Co-Branding Copy:**  
  `PERRY в Україні — ТОВ "Антекстрой" успішно представляє в Україні одного зі світових лідерів у галузі виробництва зернового обладнання.`
- **UI Palette Integration Rule:** Keep the approved light **Warm Architectural** canvas (`#f4f1ea` / `#fcfbf8`, zero graphite/dark themes), use the official `perry-logo.png` + `antekstroy-logo.png` in the header/about/export views, and harmonize industrial equipment accents with Perry navy (`#1b54b5` / `#24346B`) and Antekstroy burgundy/crimson (`#7D0F2B` / `#C41E2F`) sparingly for brand authenticity.

---

## 2. Detailed Breakdown of the 5 Prototypes

### P1 — `grain-drying-complex-visualization.zip`
- **Stack:** React `19.2.6`, Three.js `0.187.0` (imperative WebGL), Tailwind v4, Lucide icons, `vite-plugin-singlefile`.
- **Architecture:** Modular scene builders (`src/scene/buildPlant.ts`, `site.ts`, `machines.ts`, `storage.ts`, `parts.ts`, `renderExport.ts`) + `RoomEnvironment` IBL + `src/ViewerHud.tsx` + `src/plant.ts` + `public/images/perry-overview.webp`.
- **Key Strengths:**
  - Instant first paint: opens a crisp studio preview image (`perry-overview.webp`) with interactive hotspots and transitions smoothly into real-time WebGL when dragging or clicking Orbit.
  - Built-in **8K JPEG export** (`7680 × 4320`, `render8K` in `renderExport.ts`) directly from the live 3D scene for client commercial proposals.
  - Clean modular TypeScript geometry separation (`site`, `machines`, `storage`, `parts`) + orientation cube.
- **Limitations:** Procedural WebGL plant geometry is less detailed than a dedicated Blender Cycles asset (`P3`), and lacks an internal dryer cutaway (`DRY-02`).

### P2 — `grain-drying-complex-visualization-STEP5.zip`
- **Stack:** React + React Three Fiber + Drei (`ContactShadows`, `Environment`, `Html`, `Lightformer`, `OrbitControls`).
- **Architecture:** Monolithic `src/FacilityScene.tsx` (`45,117 B`) + `src/App.tsx` (`17,083 B`) + `src/index.css` (`22,242 B`).
- **Key Strengths:**
  - Rich procedural PBR metal texture (`makeMetalTexture`) and studio `<Lightformer>` reflections inside R3F.
  - Strong station-based camera presets (`overview`, `intake`, `drying`, `storage`, `dispatch`) with detailed equipment stats UI.
- **Critical Risk / Violation of PRD:** Hardcodes unverified/fabricated technical specs in `EQUIPMENT` (e.g., `DI-2 × 60`, `120 t/h`, `Pit depth 3.2 m`) — violates `PERRY_INTERACTIVE_3D_BUILD_PACK_v0.1.md` evidence discipline (`V/R/C/U`). Single 45 KB scene file is harder to maintain or swap for GLB assets.

### P3 — `grain-drying-complex-visualization_oai63astr_m.zip` (Best Full-Plant Asset & Studio Pipeline)
- **Stack:** React + Three.js / R3F + `GLTFLoader` + `MeshoptDecoder` + **Blender 4.3 `bpy` Python build pipeline** (`source/`).
- **Asset Pipeline (`source/`):**
  - `plant.py`, `receiving.py` (`18.7 KB`), `dryer.py` (`22.4 KB`), `storage.py` (`9.6 KB`), `studio.py` (`16.6 KB`), `publish.py`, `composite.py`.
  - Exports **both** 4K Cycles studio plates (`aerial`, `plan`, `intake`, `rear` + multi-res `.webp` in `public/views/`) AND a **1.4 MB Meshopt-compressed `public/perry.glb`** (`@gltf-transform/cli meshopt --quantize-position 16`) that preserves named assemblies for animated fan pivots, inspection targets, and silo cutaway!
- **UI & Viewer (`src/Explorer.tsx`, `src/Sheet.tsx`, `src/FacilityScene.tsx`, `src/Popover.tsx`):**
  - Dual-mode experience: ultra-clean 4-plate Studio Sheet (`Sheet.tsx`) for instant photorealistic presentation + interactive `perry.glb` 3D Explorer (`FacilityScene.tsx`, `13 KB`) with 8 camera presets (`aerial`, `plan`, `intake`, `rear`, `elevator`, `dryer`, `storage`, `dispatch`), `Equipment markers`, `Grain flow path`, `Silo cutaway`, and 8K sheet download.
- **Limitations:** Full plant focuses on exterior & silo cutaway; does **not** include a deep internal dryer shaft cutaway with warm/cool GLSL airflow ribbons or truck-tipping animation loop.

### P4 — `interactive-grain-dryer-cutaway_g4ch.zip` (Best Engineering Cutaway Engine)
- **Stack:** Pure Three.js `0.187.0` (`DryerEngine.ts` + `EffectComposer`: `RenderPass`, `UnrealBloomPass`, `BokehPass`, `OutputPass`) + React 19 + Tailwind v4 (`HUD.tsx`).
- **Scene Modules:**
  - `buildDryer.ts` (`67.2 KB`) + `geometryHelpers.ts` (`14.4 KB`): high-precision Perry S-series exterior + internal staggered conical air ducts, plenum chambers, axial fans, burner, walkways, ladders, discharge hopper.
  - `textures.ts` (`21.4 KB`): seeded `mulberry32` procedural PBR materials (`galvOuter`, `galvPanel`, `galvDuct`, `galvTop`, `galvInterior`) with real spangle/normal/roughness variation.
  - `environment.ts` (`10.1 KB`): HDR (`> 1.0`) softbox studio lighting (`Color(2.6, 2.65, 2.75)`) creating rich specular metal highlights.
  - `airflowSystem.ts` (`18.4 KB`): custom **GLSL `ShaderMaterial`** curved `CatmullRomCurve3` airflow ribbons with animated `uTime`, `uEdge`/`uMid`/`uCore` temperature gradients, cleanly separating warm drying air from cool ambient air and golden grain.
  - `grainSystem.ts` (`14.5 KB`): sculpted top buffer grain heap (`BoxGeometry` heightfield displacement) + multi-stage instanced kernels (`inlet`, `column`, `hopper`, `conveyor`).
- **Key Strengths:** Photorealistic cutaway lighting, postprocessing bloom/DoF, continuous `cutaway (0..1)` slider, projected 3D pins (`ProjectedPin`), unmistakable visual separation of GLSL thermal airflow ribbons vs. sculpted golden grain.
- **Limitations:** Dryer-only scope (no intake pit/trucks/silos/load-out).

### P5 — `interactive-grain-dryer-cutaway_#2.zip` (Best R3F/Zustand Cutaway Ergonomics)
- **Stack:** R3F + Drei + `@react-three/postprocessing` + Zustand (`src/lib/store.ts`).
- **Scene Modules:** `Dryer.tsx` (`31.2 KB`), `Grain.tsx` (`KernelField` with **2,200 instanced kernels**), `Airflow.tsx` (custom soft-dot `Points` streams along `HOT_ROWS` & `COOL_ROWS`), `Scene.tsx` (`smootherstep` camera rig that cancels cleanly on user `start` drag).
- **Key Strengths:** Very clean Zustand state (`cutaway 0..1`, `explode 0..1`, `fanSpeed 0..2`, `airflow`, `grainFlow`, `labels`, `autoRotate`, `running`), **Exploded assembly view (`explode 0..1`)** matching PRD `S2`, and super concise R3F component architecture.
- **Limitations:** Dryer-only scope; particle `Points` airflow is slightly less architectural/crisp than P4's GLSL ribbon shaders.

---

## 3. Comparison Matrix

| Criterion | P1 (Procedural Plant + 8K) | P2 (STEP5 R3F) | P3 (Blender `perry.glb` + 4K Views) | P4 (Cutaway Engine + GLSL) | P5 (R3F Cutaway + Explode) |
|---|---|---|---|---|---|
| **Realism** | Good procedural | Good procedural | **Photorealistic (Blender Cycles + 1.4MB Meshopt GLB)** | **Photorealistic procedural (67KB mesh + HDR + Bloom)** | High procedural |
| **Scope** | Full complex | Full complex | **Full complex + 4K multi-angle plates** | Dryer cutaway only | Dryer cutaway only |
| **Air vs Grain Clarity** | Basic | Basic | Exterior flow path only | **Best: Custom GLSL curved ribbons + sculpted grain** | Good: 2,200 kernels + soft-dot `Points` |
| **Interactive Controls** | Orbit/Pan, 8K Export, Hotspots | Presets, Stats | 8 views, Flow, Silo Cutaway, 8K sheet | Cutaway slider, Pause, DoF, Pins | **Cutaway + Explode + FanSpeed + Smootherstep cam** |
| **Evidence Honesty** | Clean | **Fabricates specs** (`120 t/h`) | Clean | Mostly clean | Check labels for fabricated temp/rates |
| **Maintainability** | Good | Poor (45 KB monolith) | **Best (Python `bpy` source + GLB)** | High (pure TS modules) | **High (clean R3F + Zustand)** |

---

## 4. Hybrid Blueprint ("Perry Interactive 3D v1.0 Hybrid")

To achieve maximum realism, engineering honesty (`V/R/C/U`), and zero-lag laptop performance, combine the 5 prototypes + our current work into one cohesive 3-layer architecture:

1. **Full Complex Mode (`Огляд комплексу` & `Цикл роботи` & `Ракурси`) — from P3 + P1 + Ours:**
   - Use **P3's** `public/perry.glb` (1.4 MB Meshopt-compressed Blender model, preserving named assemblies) + `GLTFLoader` + `MeshoptDecoder` as the hero 3D plant mesh, plus **P3's** `public/views/` 4K Cycles plates for instant Studio Sheet / 8K export (also keep **P1's** `render8K` live snapshot exporter).
   - Overlay our **Playable 6-Stage Cycle** (`▶ Старт / ⏸ Пауза / ↺ Спочатку / Таймлайн`) with animated tipping truck action and flow markers.
2. **Inside Dryer Cutaway Mode (`Всередині сушарки`) — from P4 + P5:**
   - Mount **P4's** dedicated high-precision dryer cutaway engine (`buildDryer.ts` + `textures.ts` + `environment.ts` HDR softboxes + `EffectComposer`/`UnrealBloomPass`) OR port its exact **GLSL `ShaderMaterial` airflow ribbons** (`airflowSystem.ts`) + sculpted grain mound & 2,200 instanced kernels (`grainSystem.ts` / `P5 KernelField`) + **P5's** `cutaway (0..1)` & `explode (0..1)` sliders!
   - Why: **GLSL shaded ribbons (`#dc2626`/`#f97316` warm, `#0284c7`/`#38bdf8` cool)** are visually unmistakable from dense golden kernels (`#d4a028`), eliminating any visual ambiguity between air and grain.
3. **Unified Shell, Branding & Evidence Governance — Ours (Mockup 3):**
   - Keep the approved **Warm Architectural** palette (zero graphite/dark UI), official **Perry + Antekstroy** logos (`public/branding/perry-logo.png`, `public/branding/antekstroy-logo.png`), complete **UA / EN** plain human copy, WCAG 2.1 AA accessibility, and strict `V/R/C/U` evidence register (zero fabricated capacity/temperature numbers from P2).

---

## 5. Playbook: How to Consistently Get This Quality with the AI Agent

1. **Separate 3D Asset Generation from the Web Viewer:** Never ask the agent to hand-code an entire 5-machine industrial plant solely out of Three.js `<boxGeometry>` primitives in one prompt. Ask for a **Python Blender (`bpy`) generator script** (like P3 `source/*.py`) or **Unreal Engine** export -> Meshopt-compressed `.glb` (`<= 2 MB`), and let React/Three.js focus on loading, camera, shaders, and animation.
2. **Split "Whole Complex" and "Deep Cutaway" into Two Focused Modules:** P3 succeeded because it didn't try to render 2,200 kernels and GLSL internal ducts inside the 40m full-plant scene; P4/P5 succeeded because they dedicated 100% of their geometry/shader budget to the dryer interior.
3. **Give a Concrete Technical Graphics Checklist Instead of "Make It Realistic":** Explicitly specify:
   - HDR `Environment` / `Lightformer` values (`> 1.0`) for metallic reflections;
   - Seeded procedural normal/roughness/spangle maps (`mulberry32` CanvasTexture);
   - Custom GLSL `ShaderMaterial` curved tubes (`CatmullRomCurve3`) for airflow;
   - `InstancedMesh` (1,500–2,500 items) for grain kernels + `EffectComposer` subtle Bloom;
   - Smooth camera interpolation (`smootherstep`) that cancels on user `start`.
4. **Lock Brand Assets & Evidence Rules Before Coding:** Provide real PNG/SVG logos (`public/branding/`) and real reference renders/photos upfront, and ban fabricated specs (`V/R/C/U`).
