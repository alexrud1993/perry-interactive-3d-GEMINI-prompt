# Perry Interactive 3D

Browser-based 3D engineering presentation for Perry grain-drying and handling equipment. This repository builds a static site for GitHub Pages.

> **Model disclaimer:** Geometry and dimensions are reconstructed from public product information and visual references. This presentation is not a site-specific CAD drawing or an official engineering plan.

## Features

- Interactive plant view with equipment selection, process playback, camera presets, and an animated grain/airflow path.
- Dryer cutaway with orbit controls, annotations, and inspection cards.
- **Clean View:** select the eye control or press `H`; restore the interface with the corner button, `H`, or `Esc`.
- Independent label visibility control.
- On screens up to 768 px, controls and inspection cards use a three-state bottom sheet; a compact layout is used in landscape.
- Ukrainian and English interface, responsive 4K photo plates, and PNG snapshots.

## Run locally

```bash
npm ci
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

Vite uses relative asset paths (`base: "./"`) so the static build can be served from the repository path `/perry-interactive-3d-GEMINI-prompt/`. The Pages workflow builds and deploys `dist/` from `main`.

## Structure

- `src/app/` — workspace shell and clean-view keyboard behavior.
- `src/components/panels/` — header, inspection card, sheet handle, and mode-specific controls.
- `src/state/` — shared application, label, and sheet state.
- `src/scene/` — React Three Fiber plant scene and Three.js cutaway viewport.
- `src/cutaway/` — procedural dryer geometry, materials, airflow, and grain simulation.
- `src/styles/global.css` — technical UI tokens and responsive layouts.
- `public/` — GLB model, branding, and photo assets.
