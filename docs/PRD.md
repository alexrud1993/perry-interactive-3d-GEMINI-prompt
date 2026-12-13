# PRD: Perry Interactive 3D

Date: 2026-12-12 · Status: approved (2026-12-12)

## 1. Idea in one sentence (+ analogy)

An interactive browser-based 3D engineering presentation platform for Perry grain drying and handling complexes (first reference: Perry S219, Shostak case, Lviv region), built as a modular, reusable demonstrator adaptable to customer configurations.

**Analogy:** Like an architectural sectional scale model on a negotiation table — a sales engineer can orbit around it, lift off outer panels to explain what happens inside, and swap modular units to fit a specific farm or elevator layout.

### Core principles

1. **Engineering credibility first; visual polish second.** Never invent dimensions, internal geometry, temperatures, pressures, moisture curves, or performance numbers and present them as verified Perry specs.
2. **Evidence transparency (V/R/C/U).** Every represented unit and dimension is classified as Verified (`V`), Reconstructed (`R`), Conceptual (`C`), or Unknown (`U`) in documentation and metadata; inspection mode reveals this cleanly without cluttering customer presentations.
3. **Modular, GLB-ready architecture.** Each equipment unit (`DRY-01`, `DRY-02`, `AIR-01`, `AIR-02`, `DIS-01`, `ASP-01`, `TRN-01`, `CTRL-01`, `STR-01`) is an independent module with stable IDs so procedural blockouts can later be replaced by Blender GLB assets.
4. **Frontend-only & zero paid dependencies.** Runs locally in a modern browser with no backend, database, auth, or paid APIs.
5. **Restrained industrial presentation UI.** Light/neutral background, dark text, aqua/cyan accent, clean typography, no generic "AI dashboard" clutter — the 3D scene stays primary.
6. **Bilingual UI (UA / EN).** Ukrainian by default for local B2B presentations, with instant switching to English.

### Lessons from previous materials & sales context

- From `Етапи продажу елеваторного обладнання.pdf`: B2B elevator sales involve 10 stages and 4+ decision-makers (owner, chief engineer, agronomist, CFO). Sales Stage 3 (technological chain & 3D layout) and Stage 4 (commercial proposal defense before owner & chief engineer) require clear visual explanation of grain flow, fire safety (pre-cleaning before drying), fuel efficiency, and galvanized steel construction without misleading technical claims.
- From `perry.in.ua` (`shostak-s219`, `grain-dryers-s`, `aspirator-cleaners`) and `antek-stroy.com.ua`: official public pages confirm process principles (gravity mixed-flow, top buffer, 70–75% drying / 25–30% cooling series-level proportions, conical air ducts, smooth interior without ledges/bolts, AC-60 pre-cleaning before high-temp zone) and key Shostak headline metrics (S219 30 t/h, AC-60 aspirators, 60 t/h transport), while omitting detailed CAD dimensions — reinforcing strict separation of verified vs. reconstructed geometry.

## 2. Users and problem

- **Primary users:** Perry Ukraine / Antekstroy sales representatives and project engineers presenting grain drying complexes to agricultural clients.
- **Secondary audience (viewers):** Farm/agroholding owners, chief engineers, agronomists, and financial decision-makers.
- **Problem:** Explaining how a modular grain drying complex works — equipment roles, connections, fire-safety pre-cleaning, gravity mixed-flow drying vs. cooling zones, and hot/exhaust air paths — is difficult with flat 2D schematics or static renders. Meanwhile, generic 3D animations often invent technical accuracy and cannot be adapted per configuration.

## 3. Goals / success metrics

- Opens reliably in a desktop browser (`npm run dev` / `npm run build`) with usable FPS on an ordinary modern laptop.
- Clearly demonstrates all three planned modes in full v0.1: Complete Complex (Mode A), Process Demonstration (Mode B), and Internal Engineering View (Mode C).
- Zero fabricated Perry specifications or misleading engineering labels; preliminary reconstructed status clearly disclosed.
- Clean TypeScript production build (`npm run build`) with zero console/build errors.

## 4. MVP features (MoSCoW)

### Phase 1 — Stage 0–1 (First delivery gate for user review)

| # | Feature | Priority |
|---|---|---|
| M1 | Vite + React + TypeScript + Three.js + React Three Fiber + Drei frontend-only app (`npm run dev` & `npm run build` clean) | Must |
| M2 | Interactive 3D viewport with orbit, zoom, pan, reset-camera action, ground plane, and scale reference | Must |
| M3 | Modular Perry S219 reference dryer blockout (reconstructed proportions) with separate logical groups: upper buffer section, main drying section, lower cooling/discharge section, support structure, visible air-system placeholders, plus light contextual placeholders (AC-60 aspirator, transport/elevator context) | Must |
| M4 | Clean desktop-first industrial shell (light/neutral background, aqua/cyan accent) with compact equipment list and UA/EN language switcher (UA default) | Must |
| M5 | Clear visible disclaimer that the model is a preliminary reconstructed visualization, not an official Perry engineering drawing, plus `README.md` | Must |

### Phase 2 — Stages 2–5 (Full v0.1 prototype after Stage 0–1 review)

| # | Feature | Priority |
|---|---|---|
| M6 | Equipment selection, 3D highlight, and side information panel with hide/isolate controls | Must |
| M7 | Internal engineering/source-inspection mode toggle showing V/R/C/U evidence badges & source notes (hidden in standard customer presentation mode) | Must |
| M8 | Mode C — Sectional/cutaway view of the dryer exposing conceptual grain column, conical air ducts, drying (70–75% series-level ref) vs. cooling (25–30% series-level ref) zones, fans/heat source, discharge | Must |
| M9 | Mode B — Qualitative grain-flow and airflow animations with play/pause/reset and process-stage indicator | Must |
| M10 | Full-screen presentation mode and lighting/material/performance polish | Must |
| S1 | Toggle visibility of individual equipment groups | Should |
| S2 | Exploded/isolated view for major dryer sections | Should |
| C1 | Camera preset viewpoints (Front, Top/Process, Cutaway Close-up) | Could |

### Optional extra ideas (brainstorm, not yet agreed)

- Guided sales-story tour ("Next step" walkthrough aligned with B2B Stage 3–4 proposal defense).
- Simple configuration preset switcher (e.g., S219 + AC-60 standalone vs. S219 + buffer silos + truck load-out).
- PNG snapshot export of the current 3D viewport for embedding into commercial proposals.

## 5. Out of scope (explicitly NOT doing in v0.1)

- Exact production-ready S219 CAD geometry or certified engineering drawings.
- CFD (computational fluid dynamics) or DEM (discrete-element) particle simulation.
- Real or fabricated thermal, moisture-reduction, pressure, residence-time, or airflow calculations.
- Customer-specific parametric quoting/pricing engine or CRM integration.
- Backend server, database, user accounts, cloud services, or multi-user editing.
- Mobile-first UI optimization (desktop/laptop presentation resolution first).

## 6. Acceptance criteria (Given / When / Then)

1. **Stage 0–1 — App & 3D Navigation:**
   - **Given** a fresh install (`npm install` & `npm run dev` / `npm run build`), **When** the user opens the app in a desktop browser, **Then** the 3D scene loads with zero runtime/console errors, displays the modular S219 dryer blockout and preliminary-model disclaimer, and supports orbit, zoom, pan, camera reset, and UA/EN switching.
2. **Stage 2 — Selection & Evidence Inspection:**
   - **Given** the user clicks an equipment unit in the 3D scene or equipment list, **When** selection updates, **Then** the unit highlights in aqua/cyan, the info panel displays its localized name, description, and function without fabricated numbers, and toggling engineering inspection mode reveals its V/R/C/U status and source notes.
3. **Stage 3 — Internal Cutaway View:**
   - **Given** the user activates Mode C (Inside / Cutaway), **When** outer front/side panels hide or turn translucent, **Then** the conceptual internal grain column, conical air ducts, visually distinct drying vs. cooling zones, fans/heat source, and discharge area are clearly inspectable.
4. **Stage 4 — Qualitative Process Animation:**
   - **Given** the user switches to Mode B (Process) or enables grain/airflow toggles, **When** playback is started, paused, or reset, **Then** qualitative grain movement and separate supply/exhaust air channels animate smoothly with an explicit explanatory (non-simulation) label.
5. **Stage 5 — Presentation Polish:**
   - **Given** Presentation mode is toggled on, **When** non-essential inspection chrome is minimized, **Then** the 3D viewport fills the screen cleanly for customer demonstration and `npm run build` succeeds without errors.

## 7. Stack and architecture summary (from architect)

- **Stack:** React + TypeScript + Vite + Three.js + `@react-three/fiber` + `@react-three/drei`. No external UI frameworks or state backends required unless strictly needed.
- **Structure:** Modular separation between `src/app` (shell & layout), `src/components` (UI panels/controls), `src/scene` (Three.js/R3F viewport, lighting, camera, equipment modules, flow effects), `src/data` (equipment metadata, process stages, parametric reconstructed dimensions, evidence register), `src/i18n` (UA/EN dictionaries), and `src/state` (typed React context).

## 8. Costs (one-time / monthly)

- **One-time:** $0 (open-source frontend libraries only).
- **Monthly:** $0 (runs locally or as static build; no backend, database, or paid APIs).

## 9. Risks and open questions

1. Public materials do not expose exact S219 dimensions -> mitigate via `dimensions.ts` parametric config marked `reconstructed`.
2. Photos across model years/installations may vary -> maintain `EVIDENCE_REGISTER.md` with exact URLs and access dates.
3. Internal air-box geometry is only documented at series level -> mark internal grain column & ducts as `conceptual` (`C`).
4. Shostak installation exact ground layout is not fully visible -> keep transport (`TRN-01`) modular and clearly configurable.
5. Visually plausible cutaway could look like a CAD drawing -> enforce visible disclaimer and separate inspection mode.

## 10. Approved Scope Amendments (2026-12-12, Mockup Stage)

- **Full-plant workflow context:** Extend the complex scene beyond the standalone dryer to cover the full visual chain: covered drive-over intake pit + tipping grain truck -> intake elevator -> AC-60 pre-cleaning aspirator -> Perry S219 dryer -> overhead conveyor gallery -> conical buffer silos + corrugated flat-bottom storage silos -> truck load-out station (while keeping a quick toggle to show only the dryer).
- **Playable & pausable end-to-end animation cycle:** Users can press Play, Pause (freezing at any exact stage while keeping free 3D camera orbit/zoom), Restart, or jump directly to any process stage along a timeline.
- **Plain, human-friendly UI language:** Replace technical/abstract labels (e.g., "Контекст лінії") with clear everyday Ukrainian/English phrasing (*"Весь комплекс / Лише сушарка"*, *"Приймання зерна"*, *"Очищення"*, *"Цикл роботи"*, *"Всередині"*), wrapped in a spatial, unobtrusive floating HUD.
