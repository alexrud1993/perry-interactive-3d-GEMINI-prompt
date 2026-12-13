# Architectural & Product Decisions (ADRs)

## ADR-001: Frontend-only SPA with React, TypeScript, Vite, Three.js, R3F, Drei
- **Date:** 2026-12-12
- **Status:** Accepted (2026-12-12)
- **Context:** The Build Pack specifies a desktop-oriented interactive 3D web demonstrator with zero backend, zero paid APIs, and modular GLB-ready 3D assets.
- **Decision:** Use Vite + React + TypeScript + `three` + `@react-three/fiber` + `@react-three/drei`. Keep 3D scene components isolated from UI panels and equipment metadata.
- **Why:** Fast local iteration, strong TypeScript typing, native GLB loading path via Drei (`useGLTF`), and $0 hosting/runtime cost.

## ADR-002: Phased Implementation (Stage 0–1 Gate, then Stages 2–5)
- **Date:** 2026-12-12
- **Status:** Accepted by user
- **Context:** Build Pack Section 10–11 requires building and reviewing Stage 0–1 (working 3D scene + modular dryer blockout) before expanding into Stages 2–5, and the user confirmed starting with Stage 0–1 and then completing the full prototype.
- **Decision:** Deliver Stage 0–1 first for visual/functional verification, then immediately proceed through Stages 2–5 in the same project structure.

## ADR-003: Bilingual UI (Ukrainian default + English toggle)
- **Date:** 2026-12-12
- **Status:** Accepted by user
- **Context:** Primary sales presentations occur in Ukraine (Antekstroy / Perry Ukraine), while Build Pack templates and international demos use English.
- **Decision:** Implement typed `uk` / `en` dictionaries in `src/i18n/translations.ts` and bilingual `LocalizedText` fields in `src/data/equipment.ts`, defaulting to Ukrainian (`uk`).

## ADR-004: Direct Interactive 3D Prototype Instead of Static 2D HTML Mockup
- **Date:** 2026-12-12
- **Status:** Accepted by user
- **Context:** The 3D viewport is the primary product; building a separate 2D HTML mockup adds throwaway work without testing Three.js camera, proportions, or industrial materials.
- **Decision:** Skip a separate 2D HTML mockup and implement the clean industrial shell directly around the interactive Stage 0–1 3D scene.

## ADR-005: Unreal Engine Companion Pipeline for High-Realism Assets
- **Date:** 2026-12-12
- **Status:** Accepted by user
- **Context:** The user has Unreal Engine available locally and wants an option for higher visual realism beyond procedural blockouts, while keeping the main product an accessible browser-based demonstrator.
- **Decision:** Keep the browser-based Three.js / React Three Fiber web app as the core zero-install sales demonstrator (`$0`, runs locally on any laptop), and structure every 3D equipment module (`src/scene/equipment/`) behind a clean GLB/glTF replacement boundary (`public/models/`) so high-realism PBR models and baked textures exported from Unreal Engine (or Blender) can drop in seamlessly without refactoring UI or state.
- **Why:** Preserves instant browser access during client meetings while unlocking photorealistic industrial assets when available.

## ADR-006: Full-Plant Spatial UI, Playable Cycle & Mockup 1 (2026-12-12)
- **Date:** 2026-12-12
- **Status:** Mockup 1 created (awaiting Approval #2)
- **Context:** After reviewing Stage 1 in the browser and generating 4 Unreal-style visual references (`perry_visual_references.md`), the user requested: (1) full-plant representation from tipping truck to storage silos and load-out, (2) a playable/pausable end-to-end demonstration cycle, (3) simpler human-friendly Ukrainian labels instead of jargon like "Контекст лінії", and (4) a clickable mockup with logo variants before rebuilding the 3D app.
- **Decision:** Created self-contained `mockup/index.html` (**Mockup 1**) combining the approved Concept 1+2+3+4 visual direction, 3 distinct palettes, a 4-variant Logo Board, and interactive boards for Full Complex, Playable Work Cycle, Inside Cutaway, and Camera Presets. Amended `docs/PRD.md` accordingly.

## ADR-007: Mockup 2 Audit & Clean Light UI Architecture (2026-12-12)
- **Date:** 2026-12-12
- **Status:** Mockup 1 rejected -> Mockup 2 created (awaiting Approval #2)
- **Context:** User requested removing AI-template clutter, banning any graphite/dark theme, locking Logo Variant D, and auditing the layout with installed UI guidance plugins. (Note: Mobbin MCP returned a paid-plan requirement; audit was performed against Modern Web Guidance `content-first-noise-reduction` and `tabs` guides.)
- **Decision:** Rebuilt `mockup/index.html` as **Mockup 2**:
  - Consolidated into a single <52px top header bar with Logo D + `Perry 3D`, accessible `role="tablist"` tabs (`aria-selected` + border underline), 2 light-only palettes (`light`, `warm`), and `UA / EN` switch.
  - Made the 3D scene occupy 92%+ unobstructed on initial load; equipment inspector opens on-demand when clicking a numbered pin, with `<details>` for `V/R/C/U` source notes.
  - Moved the preliminary-model disclaimer into a native `popover="auto"` disclosure (`ⓘ Про модель`) in the compact centered bottom dock.

## ADR-008: Mockup 3 After Independent UX & Modern Web Audit (2026-12-12)
- **Date:** 2026-12-12
- **Status:** Mockup 2 audited by independent `ux-auditor` (`docs/UX-AUDIT-MOCKUP2.md`) & `modern-web-guidance legacy-scan` -> Mockup 3 built
- **Context:** Independent audit uncovered 3 Critical and 11 Major defects in Mockup 2 (incomplete EN translations across Tabs 2–4 and inspector, missing `:focus-visible` & tablist arrow-key roving tabindex, zoomed pin drift and drawer overlap, border contrast <3:1, hidden disclaimer on Tabs 2 & 4, and baked-in AI HUD in `concept3-cutaway.jpg`).
- **Decision:** Fixed all Critical/Major findings in `mockup/index.html` (**Mockup 3**): complete UA/EN coverage + dynamic `<html lang>`, WAI-ARIA tablist + Escape focus return + `:focus-visible`, shared `.zoom-canvas` so pins track zoom without drift, cropped `concept3-cutaway.jpg` to hide fake AI widgets, strengthened `--border-strong` (>3:1) and Warm `--accent` (`#92400e`), visible preliminary-model disclaimer pill across all tabs, scrubbable cycle timeline + `prefers-reduced-motion`.

## ADR-009: Approval #2 — Warm Architectural Palette & Logo D Locked (2026-12-12)
- **Date:** 2026-12-12
- **Status:** Approved by user
- **Decision:** User approved **Mockup 3**, locked **Warm Architectural** palette (`#f4f1ea` / `#fcfbf8` / `#0f766e` / `#92400e`, zero graphite), and locked **Logo Variant D** («Цикл зерна»). Proceeding to full 3D implementation (Stages 2–5).

## ADR-010: Official Perry & Antekstroy Logos + 5-Prototype Hybrid Blueprint (2026-12-13)
- **Date:** 2026-12-13
- **Status:** Documented (`docs/PROTOTYPES_ANALYSIS_AND_HYBRID_BLUEPRINT.md`)
- **Context:** User provided official Perry and Antekstroy logos and 5 prototype archives in `C:\Users\alexr\Downloads` (`grain-drying-complex-visualization.zip`, `-STEP5.zip`, `_oai63astr_m.zip`, `interactive-grain-dryer-cutaway_g4ch.zip`, `_#2.zip`).
- **Decision:** Saved official logos to `public/branding/perry-logo.png` and `public/branding/antekstroy-logo.png` with official Ukrainian co-branding text (`PERRY в Україні — ТОВ "Антекстрой"...`). Recorded full technical comparison and hybrid architecture combining P3's Meshopt Blender GLB + 4K Cycles plates, P1's 8K export, P4's GLSL airflow shaders + HDR softboxes + 67 KB cutaway, P5's `cutaway`/`explode` sliders + 2,200 instanced kernels, and our approved Warm Architectural UA/EN UI + `V/R/C/U` evidence governance.

## ADR-011: Hybrid v1.0 Implementation & Option 3 Morning Daylight Calibration (2026-12-13)
- **Date:** 2026-12-13
- **Status:** Implemented & verified (`tsc -b && vite build`, `modern-web-guidance legacy-scan`)
- **Context:** After comparing lighting concepts, the user chose **Option 3 — Natural Morning Industrial Daylight** to eliminate overexposure in the P4 (`g4ch`) cutaway and explicitly required keeping all cutaway animations 1-to-1 (falling grain, lower discharge conveyor/platform, metering rollers, spinning axial fans, and GLSL airflow ribbons on fans & inside ducts).
- **Decision:**
  - Replaced procedural plant assemblies with `src/scene/HybridPlantScene.tsx` rendering the Meshopt-compressed `public/perry.glb` Blender complex, studio ground/shadows, playable/pausable 6-stage grain cycle overlays, 4K Cycles studio plates (`public/views/*`), and PNG snapshot export.
  - Integrated P4 (`g4ch`) verbatim under `src/cutaway/` wrapped by `src/scene/CutawayViewport.tsx`, keeping every grain, conveyor, roller, fan, and airflow shader animation 1-to-1 while calibrating `DryerEngine.ts` (`toneMappingExposure = 0.86`, `UnrealBloomPass` threshold `1.18`), `environment.ts` (natural ~28° morning sun, `#d9d2c5` concrete slab, scaled HDR softboxes), and `airflowSystem.ts` (coral-red/orange warm air ribbons distinct from golden grain).
  - Delivered approved Warm Architectural UI with official Perry + Antekstroy co-branding (`public/branding/*`), full UA/EN coverage, and `V/R/C/U` evidence governance without fabricated specifications.

## ADR-012: Hybrid v1.1 — Official Perry Brochures Integration, Outdoor-Cutaway Unification, iPad WebGL Optimization & Full Audit (2026-12-13)
- **Date:** 2026-12-13
- **Status:** Implemented, audited & verified (`tsc -b && vite build`, `ux-auditor`, `npm audit --omit=dev`)
- **Context:** User provided 3 official Perry of Oakley PDFs (Savannah & Mistral Driers editions 1 & 2, Customer Case Studies) + `perryofoakley.co.uk`, noted iPad GPU lag on the dryer cutaway, requested unifying the outdoor dryer with the cutaway (plus direct transition), cutaway-style grain/air animations across the full plant, cycle speed regulation, clear 4K photo-panel download icon/flow, zone info cards inside the cutaway, and a comprehensive UX/performance/security/engineering audit.
- **Decision:**
  - Enriched `src/data/equipment.ts`, `src/data/cutawayZones.ts`, and `docs/EVIDENCE_REGISTER.md` with verified specs from the 3 official Perry brochures (`BS6399/BS5950`, `1.6 mm` ledge-free tapered ducts, `25–30%` variable cooling, pneumatic shutter discharge with phosphor-bronze bushes, `CentriKleen` 95% dust collection, `LGCRS`, hot-air recirculation 16–24%, `12" PLC` + `The Grain Sentry NIR`, `AC-60` 60 t/h pre-cleaner).
  - Unified outdoor & cutaway dryers: added in-situ X-ray grain bed + 10 staggered duct tiers + GLSL coral-red/ice-blue airflow & golden grain streams across the whole outdoor complex in `HybridPlantScene.tsx`, floating/inspector/dock direct transition into `CutawayViewport.tsx`, and matching Perry RAL 5005 blue crown, official Perry nameplate, diamond X-creased panels, and elevator feed/boot tie-ins in `buildDryer.ts` while preserving 100% of 1-to-1 animations.
  - Optimized for iPad/phones (`src/utils/qualityTier.ts`): bypassed `HalfFloatType` 4×-MSAA `EffectComposer` ping-pong on mobile/tablet TBDR GPUs, cached procedural textures, disabled per-frame static shadow re-bakes, removed `preserveDrawingBuffer: true`, used direct `Float32Array` instance matrix writes, and split bundles via `React.lazy()` + `vite.config.ts` `manualChunks`.
  - Resolved all Critical/Major findings from independent `ux-auditor` and security review (`docs/COMPREHENSIVE_AUDIT_REPORT.md`).
