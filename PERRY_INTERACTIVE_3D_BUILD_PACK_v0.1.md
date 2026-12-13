# PERRY INTERACTIVE 3D — PROJECT BUILD PACK v0.1

**Project type:** Interactive browser-based 3D demonstration of a grain drying and handling complex  
**Working title:** Perry Interactive 3D  
**Reference case:** Perry S219, Shostak installation, Lviv region  
**Development environment:** Google Antigravity  
**Document status:** Initial project brief / build instructions  
**Version:** 0.1  
**Date:** 12 December 2026

---

# 1. Project vision

Create an interactive 3D demonstration platform for grain drying and grain handling complexes based on publicly available Perry information.

The first reference is the Perry S219 installation described in the Shostak case study. It is a starting point for understanding the equipment and assembling the first scene — **not a fixed copy of that particular installation**.

The long-term product is a reusable, configurable demonstration complex that can be adapted to different customer requirements and equipment configurations.

The application must help a sales representative explain:

- what equipment makes up a grain drying complex;
- how the equipment is connected;
- how grain moves through the system;
- how the drying and cooling process works;
- how air moves through the dryer;
- what the main equipment units do;
- how a particular configuration can be adapted to a customer's needs.

The result should feel like an engineering presentation tool, not a generic 3D animation or a static marketing render.

## Core principle

**Engineering credibility first; visual polish second.**

Do not invent dimensions, internal geometry, performance values, equipment layouts, or technical parameters and present them as verified Perry specifications.

When exact information is unavailable, use clearly identified approximate or conceptual geometry. Keep such elements editable so that they can be replaced when better source material becomes available.

---

# 2. Reference information and evidence boundaries

## 2.1 Reference installation

The Perry Shostak case study describes a grain drying complex in Lviv region with the following headline information:

- Perry S219 grain dryer;
- stated dryer capacity: 30 t/h;
- integrated AC-60 pre-cleaning aspirators;
- grain handling equipment with stated capacity of 60 t/h;
- crops mentioned include corn, sunflower, soy and other grains.

These values describe the referenced case. They must not automatically be treated as universal values for every future configuration.

## 2.2 General S-series principles

Public Perry material describes general principles of the S-series dryer, including:

- vertical grain movement through the dryer by gravity;
- a buffer section at the top;
- internal air distribution boxes/ducts;
- drying and cooling zones;
- air supply and exhaust paths;
- fans and a heat source;
- a controlled grain discharge mechanism;
- automated operation.

Public descriptions indicate a typical division between drying and cooling zones. Any published proportions must be treated as **series-level reference information**, not as verified S219 engineering dimensions unless a source explicitly confirms that they apply to S219.

## 2.3 Evidence classification

Every technical feature represented in the project must belong to one of these categories:

| Code | Classification | Meaning |
|---|---|---|
| V | Verified | Directly supported by an official or otherwise reliable source |
| R | Reconstructed | Geometry or arrangement inferred from available images and descriptions |
| C | Conceptual | Simplified element used to explain a principle |
| U | Unknown | Information not yet established |

Use these classifications in project documentation and, where practical, in internal model metadata.

Do not display these codes as distracting labels in the normal customer presentation. Provide an internal engineering/source-inspection mode if needed.

## 2.4 Source priority

1. Official Perry website and official Perry product documentation.
2. Official Perry case studies and brochures.
3. Public technical documents from credible suppliers or industry sources, clearly attributed.
4. Photographs and videos, used as visual evidence rather than dimensional proof.
5. Engineering inference, always marked as reconstructed or conceptual.

Do not use unrelated manufacturers' equipment as if it were Perry equipment. Generic references may be used to understand a physical principle, but must not be represented as exact Perry construction.

---

# 3. Product concept

The application should have three principal demonstration modes.

## Mode A — Complete complex

Purpose: show the overall system to a customer.

Expected capabilities:

- orbit camera around the complex;
- zoom and pan;
- reset camera;
- select a machine or equipment group;
- highlight selected equipment;
- show equipment name and short description;
- show connections and process direction;
- hide or isolate selected equipment;
- switch between presentation and inspection views.

## Mode B — Process demonstration

Purpose: explain the route followed by grain.

Conceptual process stages:

1. Grain reception.
2. Initial handling and transfer.
3. Pre-cleaning / aspiration, where included in the selected configuration.
4. Transfer to the dryer.
5. Grain movement through the drying zone.
6. Grain movement through the cooling zone.
7. Controlled discharge.
8. Transfer to storage or the next process stage.

The exact route and equipment list must remain configurable. Do not assume that every installation contains every stage or that all equipment is arranged identically.

The first prototype may show a simplified process route. It does not need physically accurate particle simulation.

## Mode C — Internal engineering view

Purpose: explain how the dryer works.

Planned capabilities:

- sectional/cutaway view of the dryer;
- hide or make selected outer panels transparent;
- expose the internal grain column and air distribution elements;
- distinguish drying and cooling zones;
- show grain movement downward;
- show hot-air supply and exhaust-air paths;
- show the role of fans and heat source;
- show the discharge area.

Important: air paths, temperatures, pressure, residence time, moisture reduction and operating values must not be invented. In the first prototype, use qualitative visual explanation only unless verified data is available.

---

# 4. Equipment scope

The complex is a modular assembly. Each equipment unit must be a separate 3D object or logical group, not fused into one uneditable mesh.

## 4.1 Main equipment groups

| ID | Equipment group | Initial prototype representation |
|---|---|---|
| DRY-01 | Perry S-series dryer, S219 reference | Main 3D object; exterior blockout with separable sections |
| DRY-02 | Dryer internal grain column | Simplified internal structure, prepared for cutaway |
| AIR-01 | Air distribution system | Conceptual ducts/boxes with separate supply and exhaust paths |
| AIR-02 | Fans and heat source | Separate placeholder units; exact arrangement pending verification |
| DIS-01 | Grain discharge | Separate lower mechanism; detailed construction pending verification |
| ASP-01 | AC-60 aspirator | Separate equipment object; geometry based on available public references |
| TRN-01 | Grain handling equipment | Modular conveyors, elevators and spouts; exact layout configurable |
| CTRL-01 | Automation and control | Optional cabinet / control panel representation |
| STR-01 | Support structures and access | Platforms, stairs, ladders and support steel, only where supported by references |

## 4.2 Modeling requirements

- Use real-world scale where dimensions are known.
- Store units consistently in meters.
- Keep object origins and pivots sensible.
- Use descriptive object names and stable IDs.
- Separate major assemblies, panels and functional groups.
- Avoid excessive polygon counts on hidden or repetitive details.
- Use reusable components for repeated structural elements.
- Make the dryer suitable for sectional viewing.
- Keep geometry editable in Blender before export.
- Export web-ready GLB/GLTF assets.

## 4.3 Unknown dimensions

If exact dimensions are not publicly available:

- do not label estimated dimensions as official;
- create a proportional blockout;
- store estimated dimensions in a separate configuration/data file;
- mark the affected geometry as reconstructed;
- keep the model parametric or easy to revise;
- document which photographs or references informed the estimate.

---

# 5. First prototype — strict scope

The first prototype is a **working vertical slice**, not the complete product.

## 5.1 Prototype objective

Deliver a browser application that opens reliably and presents a navigable 3D scene containing a first-pass modular grain dryer based on the S219 reference, with a small amount of surrounding equipment to establish context.

## 5.2 Must-have features

1. A running web application.
2. A 3D viewport with a usable camera.
3. Orbit, zoom and pan controls.
4. A reset-camera action.
5. A main dryer blockout with recognizable industrial proportions.
6. Separate 3D groups for:
   - main dryer body;
   - upper section;
   - drying section;
   - cooling/lower section;
   - support frame;
   - visible air-system placeholders;
   - discharge area.
7. A clean, minimal interface.
8. A side panel or information card for the selected object.
9. Basic selection/highlighting of at least the main dryer and its major groups.
10. A simple cutaway/inspection toggle, even if the first internal geometry is simplified.
11. A visible disclaimer that this is a preliminary reconstructed model and not an official Perry engineering drawing.
12. A short README explaining how to install and run the project.

## 5.3 Should-have features, only after must-haves work

- Toggle visibility of equipment groups.
- Exploded/isolated view for one or two major dryer sections.
- Qualitative grain-flow animation.
- Qualitative airflow animation with separate visual channels.
- A small process-stage indicator.
- Full-screen presentation mode.

## 5.4 Explicitly out of scope for prototype v0.1

Do not spend time on these until the first prototype is stable:

- exact production-ready S219 geometry;
- certified engineering drawings;
- CFD or physically accurate airflow simulation;
- discrete-element grain simulation;
- real thermal calculations;
- verified moisture and temperature calculations;
- customer-specific configuration engine;
- backend, accounts, database or cloud services;
- multi-user editing;
- CRM integration;
- quoting or pricing;
- mobile-first optimization.

Do not fake these functions with labels that imply engineering accuracy.

---

# 6. User interface concept

Visual direction:

- clean, modern industrial presentation;
- light or neutral background;
- restrained dark text and interface surfaces;
- aqua/cyan accent for primary actions and selected elements;
- clear typography;
- minimal visual clutter;
- no generic “AI dashboard” aesthetic;
- 3D model remains the main focus.

Suggested screen layout:

```text
┌────────────────────────────────────────────────────────────────────┐
│ PERRY INTERACTIVE 3D                 [Complex] [Process] [Inside]  │
├───────────────┬────────────────────────────────────┬───────────────┤
│ EQUIPMENT     │                                    │ INFORMATION   │
│               │                                    │               │
│ Dryer         │                                    │ Selected unit │
│ Aspirator     │            3D VIEW                 │ Description   │
│ Elevator      │                                    │ Function      │
│ Conveyor      │                                    │ Data status   │
│               │                                    │               │
│               │                                    │ [Isolate]     │
├───────────────┴────────────────────────────────────┴───────────────┤
│ [Reset view] [Cutaway] [Show grain] [Show airflow] [Presentation]  │
└────────────────────────────────────────────────────────────────────┘
```

This is a layout direction, not a demand to reproduce the ASCII mockup pixel-for-pixel.

The interface should work at a typical desktop/laptop resolution first. Do not compromise 3D usability to force a mobile layout into prototype v0.1.

---

# 7. Technical architecture

## 7.1 Recommended stack

- React
- TypeScript
- Vite
- Three.js
- React Three Fiber
- Drei helpers for common scene controls and utilities
- Blender for modeling
- GLB/GLTF for model delivery

Use stable compatible package versions. Do not add libraries without a clear need.

## 7.2 Architecture principles

- Frontend-only for the first prototype.
- No backend.
- No paid APIs.
- No external runtime dependency for core operation.
- Keep 3D scene logic separate from UI components.
- Keep equipment metadata separate from mesh implementation.
- Use stable IDs for equipment.
- Keep configuration data outside deeply nested component code.
- Avoid a monolithic React component.
- Make the scene modular so more equipment can be added later.

## 7.3 Suggested project structure

```text
perry-interactive-3d/
├─ public/
│  ├─ models/
│  │  └─ README.md
│  ├─ textures/
│  └─ references/
│     └─ README.md
├─ src/
│  ├─ app/
│  │  ├─ App.tsx
│  │  └─ layout/
│  ├─ components/
│  │  ├─ ui/
│  │  └─ panels/
│  ├─ scene/
│  │  ├─ Scene.tsx
│  │  ├─ CameraControls.tsx
│  │  ├─ lighting/
│  │  ├─ equipment/
│  │  │  ├─ Dryer/
│  │  │  ├─ Aspirator/
│  │  │  └─ Transport/
│  │  └─ effects/
│  ├─ data/
│  │  ├─ equipment.ts
│  │  ├─ process.ts
│  │  └─ evidence-register.ts
│  ├─ state/
│  ├─ styles/
│  └─ main.tsx
├─ docs/
│  ├─ PROJECT_BRIEF.md
│  ├─ TECHNICAL_SPEC.md
│  ├─ EVIDENCE_REGISTER.md
│  └─ CHANGELOG.md
├─ package.json
├─ README.md
└─ vite.config.ts
```

The agent may adjust this structure if it has a clear technical reason. It must document meaningful deviations.

## 7.4 Performance principles

- Prefer optimized GLB models for detailed assets.
- Use instancing for repeated geometry.
- Do not create each grain particle as a separate heavyweight scene object.
- Keep animation update loops efficient.
- Avoid unnecessarily large textures.
- Load large assets only when needed.
- Preserve a usable frame rate on an ordinary modern laptop.
- Add a simple loading state and a clear error state if a model fails to load.

---

# 8. Data and model metadata

Every equipment unit should have metadata similar to:

```ts
type EvidenceStatus = "verified" | "reconstructed" | "conceptual" | "unknown";

type EquipmentItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  function: string;
  evidenceStatus: EvidenceStatus;
  sourceNotes?: string[];
  modelPath?: string;
  parentId?: string;
};
```

The prototype must not contain fabricated technical specifications.

If a value is unknown, omit it or label it as unknown. Do not replace missing data with plausible-looking numbers.

Suggested metadata examples:

- `DRY-01` — S-series dryer / S219 reference — reconstructed exterior.
- `DRY-02` — internal grain column — conceptual until geometry is verified.
- `AIR-01` — air distribution — conceptual/reconstructed.
- `ASP-01` — AC-60 aspirator — reference-based blockout.
- `TRN-01` — transport line — configurable placeholder.

---

# 9. Development stages and acceptance criteria

## Stage 0 — Project setup

Deliverables:

- initialized Vite + React + TypeScript application;
- dependencies installed;
- development server starts;
- production build succeeds;
- basic README.

Acceptance:

- `npm install` completes;
- `npm run dev` starts the application;
- `npm run build` completes without errors.

## Stage 1 — 3D scene and dryer blockout

Deliverables:

- camera and lighting;
- ground plane and scale reference;
- recognizable dryer exterior blockout;
- separate logical groups;
- orbit/zoom/pan;
- reset camera.

Acceptance:

- scene opens without runtime errors;
- user can inspect the dryer from all sides;
- equipment groups are logically separated;
- model proportions are coherent;
- no claims of exact dimensions are shown.

## Stage 2 — Selection and information panel

Deliverables:

- equipment selection;
- selected-object highlight;
- information panel;
- evidence status visible in inspection mode.

Acceptance:

- selecting an equipment group updates the panel;
- selecting another group updates the panel correctly;
- unknown data is not fabricated.

## Stage 3 — Internal inspection

Deliverables:

- cutaway/sectional inspection mode;
- simplified internal dryer structure;
- drying and cooling zones visually differentiated;
- air distribution components separated into groups.

Acceptance:

- internal elements can be inspected;
- external geometry does not permanently obscure the cutaway;
- conceptual elements are identified as such in engineering metadata.

## Stage 4 — Process animation

Deliverables:

- qualitative grain-flow animation;
- separate qualitative airflow visualization;
- play/pause/reset controls.

Acceptance:

- animation can be started, paused and reset;
- grain and air are visually distinguishable;
- animation is explicitly explanatory, not a validated physical simulation.

## Stage 5 — Presentation polish

Deliverables:

- coherent lighting and materials;
- polished interface;
- presentation mode;
- performance optimization.

Acceptance:

- application is suitable for a guided customer demonstration;
- no broken controls;
- no missing assets;
- production build passes.

---

# 10. Working rules for Google Antigravity

Antigravity should act as a technical lead and implementation agent.

## Mandatory workflow

1. Read this entire Build Pack before coding.
2. Inspect the new project workspace.
3. Report the detected environment and any existing files.
4. Create a short implementation plan.
5. Start with Stage 0 and Stage 1 only.
6. Do not implement later stages until the first 3D scene is working and reviewed.
7. Prefer simple, maintainable solutions.
8. Do not introduce a backend.
9. Do not invent Perry engineering specifications.
10. Do not claim that conceptual geometry is an exact manufacturer model.
11. Keep the application runnable after each meaningful change.
12. Run the production build and report the result.
13. Summarize created/changed files and any known limitations.

## Autonomy boundaries

- The agent may create and edit files inside the new project workspace.
- The agent may install normal project dependencies required by the agreed stack.
- The agent must not delete unrelated files.
- The agent must not overwrite files outside the project.
- The agent must not publish or deploy the application.
- The agent must not introduce paid services or API dependencies.
- The agent must not silently change the agreed frontend-only architecture.
- If an important engineering assumption is needed, document it instead of presenting it as fact.

## Code quality

- TypeScript should be used meaningfully; avoid unnecessary `any`.
- Components should have clear responsibilities.
- Keep equipment IDs stable.
- Avoid hardcoded business data scattered through UI components.
- Keep scene configuration and equipment metadata in data modules.
- Add comments where an engineering approximation could be mistaken for verified geometry.
- Fix console errors and build errors before declaring a stage complete.

---

# 11. First launch prompt for Google Antigravity

Copy the prompt below into the new Antigravity project after placing this Build Pack in the project root.

---

## PROMPT — INITIALIZE PERRY INTERACTIVE 3D

You are the technical lead and implementation agent for a new project called **Perry Interactive 3D**.

Read `PERRY_INTERACTIVE_3D_BUILD_PACK_v0.1.md` completely. Treat it as the controlling project brief.

### Goal

Build the first working browser-based 3D prototype of a modular grain drying complex. Use the Perry S219 Shostak case as a reference for the first dryer blockout, but design the application as a reusable demonstration platform that can later support other Perry equipment configurations.

### First task scope

Implement **Stage 0 and Stage 1 only**:

1. Inspect the workspace.
2. Initialize React + TypeScript + Vite if the project is empty.
3. Add Three.js, React Three Fiber and Drei where appropriate.
4. Create a clean desktop-oriented application shell.
5. Create a navigable 3D scene.
6. Build a first-pass modular dryer blockout with separate logical groups:
   - upper section;
   - main drying section;
   - lower cooling/discharge section;
   - support structure;
   - visible air-system placeholders.
7. Add orbit, zoom, pan and reset-camera controls.
8. Add a simple equipment list or scene inspector if it does not delay the 3D scene.
9. Use a restrained industrial visual style with aqua/cyan accents.
10. Add a clear note that this is a preliminary reconstructed model, not an official Perry engineering drawing.

### Engineering constraints

- Do not pretend that estimated dimensions are official.
- Do not invent exact S219 internal geometry.
- Do not invent operating temperatures, airflow rates, moisture values or validated performance.
- Do not model a physically accurate grain or airflow simulation in this stage.
- Use modular components and stable equipment IDs.
- Keep all geometry easy to replace with Blender GLB assets later.
- Do not add a backend, database, authentication, paid API or cloud dependency.
- Do not build a generic admin dashboard. The 3D scene is the primary product.

### Visual requirements

The application should look like a professional industrial product demonstrator:

- neutral/light background;
- clear typography;
- minimal interface;
- high-quality but restrained materials;
- a central 3D viewport;
- compact equipment navigation;
- no excessive cards, gradients or decorative clutter.

### Execution rules

- First inspect the workspace and report what you find.
- Then provide a concise plan.
- Then implement Stage 0 and Stage 1.
- Do not continue into Stage 2 or later without reporting the result of the first stage.
- Run `npm run build`.
- Fix all errors caused by your changes.
- Provide exact commands to run the application.
- Report:
  1. files created or changed;
  2. implemented features;
  3. build/test results;
  4. known limitations;
  5. recommended next step.

Do not stop at a static mockup. Deliver a working interactive 3D scene.

---

# 12. Initial source register

Create and maintain `docs/EVIDENCE_REGISTER.md`.

Start with these reference entries:

| Source | Intended use | Limitation |
|---|---|---|
| Perry Shostak S219 case study | Reference installation, S219, AC-60, stated capacities and crop context | Does not provide complete engineering drawings or full equipment layout |
| Perry official S-series product information | General dryer operating principle and system components | Series-level information is not automatically S219-specific |
| Perry official grain handling information | General equipment categories and process context | Does not establish the exact layout of the reference installation |

The agent must add exact URLs, access dates and a short note describing which specific facts each source supports. Do not cite a page for facts it does not contain.

---

# 13. Risks and open questions

Maintain these as explicit project risks:

1. Public materials may not expose exact S219 dimensions.
2. Photos may show different model years or configurations.
3. Internal air-box geometry may be only partially documented.
4. The Shostak installation layout may not be fully visible in public material.
5. AC-60 geometry and interfaces may need further source research.
6. Transport equipment configuration may vary by customer.
7. A visually plausible cutaway can still be technically wrong.

## Mitigation

- keep uncertain elements modular;
- maintain evidence status;
- avoid false precision;
- use a reference image board;
- revise geometry when stronger evidence appears;
- separate educational visualization from engineering calculation.

---

# 14. Definition of success for prototype v0.1

The first prototype is successful when:

- it launches locally in a browser;
- the user can rotate, zoom and inspect the 3D dryer;
- the dryer is built from separate logical groups;
- the interface is clear and professional;
- the codebase is modular enough to add real GLB assets;
- the application builds successfully;
- the project does not misrepresent approximate geometry as official engineering data.

**The priority is a stable, inspectable 3D foundation. Not a large feature list.**

---

# 15. Immediate next actions

1. Create a new empty project in Google Antigravity.
2. Save this file in the project root as `PERRY_INTERACTIVE_3D_BUILD_PACK_v0.1.md`.
3. Paste the initial launch prompt from Section 11.
4. Let Antigravity inspect the workspace and implement Stage 0–1.
5. Review the first scene before authorizing internal reconstruction and animation.

**Project rule:** do not expand scope until the current stage is working, inspectable and accepted.
