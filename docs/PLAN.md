# Implementation Plan — Perry Interactive 3D (Phase 2: Full Complex & Animations)

## Approved Visual & UX Baseline (Approval #2, 2026-12-12)
- **Palette:** Warm Architectural (`#f4f1ea` canvas, `#fcfbf8` surfaces, `#0f766e` primary, `#92400e` badge accent; zero graphite).
- **Logo:** Variant D ("Grain Cycle").
- **UI Pattern:** Single `52px` top bar, accessible `role="tablist"` (`Огляд комплексу`, `Цикл роботи`, `Всередині сушарки`, `Ракурси`), always-visible top-left preliminary-model disclaimer pill with native `popover="auto"`, on-demand right inspector drawer with `<details>` for `V/R/C` accuracy, and complete bilingual UA/EN support.

## Tasks & Acceptance Criteria

1. **Data, Layout & Bilingual Dictionaries (`src/data/`, `src/i18n/`, `src/state/`)**
   - Parametric full-plant coordinates in `src/data/dimensions.ts` (`IN-01`, `ASP-01`, `DRY-01`, `DRY-02`, `TRN-01`, `STO-01`, `OUT-01`, `CTRL-01`).
   - Complete UA/EN metadata & 6-stage process timeline (`src/data/equipment.ts`, `src/data/process.ts`, `src/i18n/translations.ts`).
   - Acceptance: zero fabricated S219 specs; `document.documentElement.lang` syncs on UA/EN switch.

2. **Full 3D Complex & Animations (`src/scene/`)**
   - Covered intake pit + animated tipping European grain truck (`IntakePitAssembly.tsx`).
   - Modular S219 dryer with Mode C front cutaway exposing `DRY-02` internal grain column, staggered inverted conical ducts, warm drying zone (~72%) & cool cooling zone (~28%) airflow (`DryerAssembly.tsx`).
   - AC-60 aspirator with polycarbonate window (`AspiratorBlockout.tsx`), twin conical buffer silos + corrugated flat-bottom silos with cutaway grain pile + elevated truck load-out with pouring stream (`SilosAssembly.tsx`), elevators & overhead blue conveyor bridge (`TransportBlockout.tsx`).
   - `InstancedMesh` golden grain flow along the full complex path + stage beacon (`ProcessFlowEffects.tsx`).
   - Smooth preset camera transitions (`overview`, `top`, `eye`, `rear`, `dryerOnly`, `inside`) yielding immediately to user orbit.

3. **Approved Warm UI Shell (`src/components/`, `src/app/`, `src/styles/`)**
   - `HeaderBar`, `DisclaimerPill`, `InspectorDrawer` (`‹/›`, `Escape`, `<details>`), `BottomDock` (context-sensitive per active tab, scrubbable cycle timeline).
   - Acceptance: `npm run build` clean, `modern-web-guidance legacy-scan` clean, zero console/network errors in live browser check.
