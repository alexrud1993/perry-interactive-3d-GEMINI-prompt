# Architecture — Perry Interactive 3D

Updated: 2026-12-13

## Runtime

The app is a static React 18 + TypeScript SPA. Vite builds it into `dist/`; no backend is required. `base: "./"` keeps JavaScript, CSS, GLB, logo, and photo URLs relative for the GitHub Pages project path.

```text
AppStateProvider
└─ WorkspaceShell
   ├─ HeaderBar (tabs, language, labels, Clean View)
   └─ viewport-stage
      ├─ HybridPlantScene (R3F Canvas) | CutawayViewport (Three.js engine)
      ├─ InspectorDrawer
      └─ BottomDock / mobile Bottom Sheet
```

## State and interaction

`src/state/AppStateContext.tsx` owns the active tab, selected plant or dryer zone, camera requests, animation controls, `cleanView`, `labelsVisible`, and the shared `SheetState` (`collapsed | half | expanded`). `src/i18n/translations.ts` supplies the Ukrainian and English UI strings.

- Clean View leaves the 3D viewport and one safe-area-aware restore control. The restore control dims after 2.5 seconds of inactivity and reappears on pointer activity or an edge tap. `H` toggles the mode; `Esc` exits it.
- Labels can be hidden without disabling the underlying hotspots. Clean View hides both labels and hotspots.
- On narrow layouts, the active controls or inspector use a shared three-state sheet. The sheet handle supports click and vertical swipe.

## 3D rendering

- `src/scene/HybridPlantScene.tsx` renders the Meshopt-compressed plant asset with React Three Fiber and Drei OrbitControls.
- `src/scene/CutawayViewport.tsx` manages the standalone Three.js `DryerEngine` lifecycle and projected annotation controls.
- `src/cutaway/` contains procedural dryer geometry, procedural material maps, lighting, grain particles, and airflow visualization.
- `src/utils/qualityTier.ts` sets quality budgets by hardware tier. DPR is capped at 2 and further limited by the selected quality tier. The mobile cutaway reduces texture and particle budgets and disables desktop post-processing.

## Assets and deployment

- `public/perry.glb` — Meshopt-compressed plant model.
- `public/branding/` — Perry and Antekstroy marks.
- `public/views/` — responsive WebP previews and downloadable JPEG plates.
- `.github/workflows/deploy.yml` builds with Node 22 and deploys `dist/` through GitHub Pages Actions when `main` is updated.

## Verification

Run `npm ci`, `npm run build`, and `npm audit`. Use browser automation on desktop, portrait mobile, small mobile, and landscape mobile to verify interaction, camera behavior, renderer metrics, console output, and network requests. The production asset paths can also be exercised from the repository subpath by serving the `dist/` directory there.
