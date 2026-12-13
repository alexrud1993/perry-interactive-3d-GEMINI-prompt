# UX, Accessibility & Visual-Craft Audit — Mockup 2 (`mockup/index.html`)

**Date:** 2026-12-12  
**Audited artifact:** `mockup/index.html` (Mockup 2)  
**Reference spec:** `docs/PRD.md` (incl. Section 10 Scope Amendments)  
**Standards applied:** Nielsen's 10 Usability Heuristics, WCAG 2.1 Level AA (plus WCAG 2.2 SC 2.5.8 target size reference), WAI-ARIA Authoring Practices (Tabs, Disclosure/Dialog), Anti-AI-Template / Light Industrial UI standards.  
**Note on tooling:** Contrast ratios were computed mathematically from CSS hex tokens; spatial collisions and visual artifacts were verified by inspecting `mockup/assets/concept4-diorama.jpg`, `concept3-cutaway.jpg`, and `concept2-angles.jpg`. Headless browser/axe-core was not available in the local environment, so all DOM/ARIA/CSS findings below are derived from direct static code + asset inspection.

---

## Executive Summary

Mockup 2 succeeds decisively on its core structural reset: the single `52px` top bar, uncluttered light/warm palettes (zero dark/graphite styling), 92%+ unobstructed viewport on initial load, and plain Ukrainian naming in Tab 1 match `docs/PRD.md` Section 10 well.

However, Mockup 2 has **3 Critical**, **11 Major**, and **8 Minor** defects that block accessibility compliance, break bilingual presentation readiness, and create real usability friction during live sales demos:

1. **EN translation is ~65% incomplete:** Switching to `EN` leaves `document.documentElement.lang` as `"uk"`, leaves all `UNIT_DATA` inspector cards in Ukrainian, and leaves **100% of Tabs 2, 3, and 4** (cycle steps, play/pause/hint, cutaway tags/toggles, angle presets) and all `aria-label` / `alt` attributes untranslated.
2. **Keyboard & focus accessibility gaps:** Zero `:focus-visible` styles across the entire document, missing `ArrowLeft`/`ArrowRight`/`Home`/`End` and roving `tabindex` on `role="tablist"`, missing `Escape` and focus return on the `#inspector` drawer, and missing `aria-controls` / `aria-expanded` / `aria-live` semantics.
3. **Visual/spatial & PRD compliance defects:** Zooming to `"Лише сушарка"` (`dryer-only`) leaves all 5 pins in their old coordinates; `#inspector` overlaps pins 4–5 at 1024–1280px widths; `concept3-cutaway.jpg` contains baked-in fake UI widgets that collide with `.bottom-dock`; the preliminary-model disclaimer is hidden behind a button and absent from Tabs 2 and 4; and several UI borders (`1.29:1–1.76:1`) fail WCAG 1.4.11 non-text contrast (3:1).

---

## 1. Critical Findings (Must Fix Before Approval / Implementation)

### C1. Incomplete Bilingual UA/EN Localization (~65% of UI remains Ukrainian in `EN` mode)
- **Lines:** `2`, `640`, `648`, `652`, `664`, `686–690`, `714–780`, `797–837`, `935–936`, `987–1045`
- **Problem:** Only static nodes marked with `[data-i18n]` translate on `EN` click. Everything else stays Ukrainian:
  - `<html lang="uk">` (line `2`) never updates to `"en"` (violates **WCAG 3.1.1**; screen readers read English with Ukrainian phonetics).
  - `UNIT_DATA` (`797–828`): all 5 unit codes (`IN-01 · Приймання`, etc.), titles, descriptions, and `V/R/C/U` evidence strings are Ukrainian-only. Also, if `#inspector` is already open when switching language, it does not re-render.
  - **Tab 2 (`#panel-cycle`, `714–735`, `830–837`, `935–936`):** `#cycleMarker`, `#playBtn` (`"▶ Старт циклу"`, `"⏸ Пауза"`, `"▶ Продовжити"`), `#restartBtn` (`"↺ Спочатку"`), `#cycleHint`, and all 6 `.step-chip` buttons (`"1. Приймання"` … `"6. Силоси і фура"`) have no English translations.
  - **Tab 3 (`#panel-inside`, `741–751`):** All 4 `.cut-tag` labels (`#tagBuffer`, `#tagDry`, `#tagCool`, `#tagDis`) and all 3 `[data-cut]` dock toggles (`"Потік зерна"`, `"Тепле повітря"`, `"Холодне повітря"`) stay in Ukrainian.
  - **Tab 4 (`#panel-angles`, `761–780`):** All 4 `.preset-item` titles and descriptions stay in Ukrainian.
  - **Accessibility metadata:** `aria-label` on `.tablist` (`640`), palette/language groups (`648`, `652`), `#insClose` (`687`), and all 4 `<img>` `alt` texts (`664`, `714`, `741`, `761`) stay in Ukrainian.
- **Concrete Fix:**
  1. Track `currentLang` (`"uk" | "en"`) and active inspector key (`activeUnitKey`).
  2. On language change, set `document.documentElement.lang = lang`.
  3. Extend `DICT[lang]` to cover all Tab 2/3/4 controls, cutaway tags, angle presets, `aria-label`s (`data-i18n-aria`), `alt` attributes (`data-i18n-alt`), and dynamic play/pause/fullscreen labels.
  4. Make `UNIT_DATA` and `CYCLE_STEPS` bilingual (`{ uk: ..., en: ... }`), and re-run `openInspector(activeUnitKey)` (if open) and `syncCycle()` / `togglePlay(playing)` on language switch.

### C2. Zero `:focus-visible` Indicators & Broken Keyboard Tablist Pattern
- **Lines:** `7–622` (no `:focus-visible`), `640–645`, `662`, `712`, `739`, `758`, `840–851`
- **Standards:** WCAG 2.1 AA **2.4.7 Focus Visible**, **2.1.1 Keyboard**, **4.1.2 Name, Role, Value**; WAI-ARIA Tabs Pattern.
- **Problem:**
  - There is no `:focus-visible` CSS rule anywhere in `mockup/index.html`. Keyboard users rely on inconsistent browser defaults that can be invisible against `#1d5bbf` / `#0f766e` fills or clipped by `.app { overflow: hidden }` (`61`) and `.tablist { height: 52px }` (`94`).
  - `role="tablist"` (`640–645`, `840–851`) lacks `ArrowLeft` / `ArrowRight` / `Home` / `End` keyboard navigation and **roving `tabindex`** (`tabindex="0"` on active tab, `tabindex="-1"` on inactive tabs).
  - Tabs lack `aria-controls="panel-*"`.
  - Panels 2, 3, and 4 (`712`, `739`, `758`) omit `tabindex="0"` while Panel 1 (`662`) has it.
- **Concrete Fix:**
  - Add universal accessible focus ring:
    ```css
    :focus-visible {
      outline: 2.5px solid var(--primary);
      outline-offset: 2px;
    }
    .pin[aria-pressed="true"]:focus-visible,
    .dock-btn[aria-pressed="true"]:focus-visible,
    .btn-primary:focus-visible {
      outline-color: var(--ink);
      box-shadow: 0 0 0 2px var(--bg-surface), 0 0 0 4.5px var(--primary);
    }
    ```
  - Add `aria-controls` on every `[role="tab"]`, implement roving `tabindex` inside `activateTab()`, and add a `keydown` handler on `.tablist` supporting `ArrowRight`, `ArrowLeft`, `Home`, and `End` (with wrap-around and focus move).

### C3. Zooming to `"Лише сушарка"` Breaks Pin Positions & `#inspector` Overlaps Pins 4–5
- **Lines:** `194–196`, `248–261`, `666–680`, `895–902`
- **Standards:** Nielsen #1 (Visibility of system status), #5 (Error prevention).
- **Problem:**
  - `.scene-media.dryer-only` (`194–196`) scales and translates `#complexPhoto` (`scale(1.36) translate(5%, 2%)`), while `.pin` elements (`666–680`) remain fixed at their original percentages. Pin 1 (`19%, 62%`) and Pin 3 (`43%, 37%`) drift off their equipment onto empty concrete or neighboring units.
  - On standard laptop viewports (`1024px–1280px`), `#inspector` (`width: 320px; right: 16px; top: 16px`) sits directly on top of Pin 4 (`65%, 45%`) and Pin 5 (`83%, 53%`), making it impossible to inspect Silos or Load-Out after inspecting another unit without first closing the drawer.
  - Moreover, at `<= 1020px` width, Pin 1 (`19%`) and Pin 2 (`34%`) collide horizontally because both pills are ~`150px` wide.
- **Concrete Fix:**
  - When `dryer-only` is active in the mockup, either hide non-dryer pins (`intake`, `silos`, `loadout`) and reposition `dryer` / `aspirator` pins to match the zoomed crop, or apply the zoom transform to a shared `.scene-stage` wrapper (in the real R3F 3D app, project 3D world anchors to screen coordinates each frame so pins track camera zoom/orbit automatically).
  - Add Prev/Next unit stepping buttons inside `#inspector`, and constrain `#inspector` below the pin band or dock it cleanly with a compact max-width (`296px`) / auto-offset so pins remain clickable (or render a horizontal unit pill strip inside `#inspector` header).
  - Stagger Pin 1 & Pin 2 vertically (`top: 66%` vs `top: 52%`) or move Pin 1 slightly left (`16%`) so labels never collide at `1000–1280px`.

---

## 2. Major Findings (High Priority UX, A11y & Visual-Craft Fixes)

### M1. Inspector Drawer Lacks `Escape` Close, Focus Management, and `aria-expanded`
- **Lines:** `248–265`, `666–699`, `869–893`
- **Standards:** WCAG 2.1 AA **2.1.1 Keyboard**, **2.4.3 Focus Order**, **4.1.2**; Nielsen #3 (User control & freedom).
- **Problem:**
  - Pressing `Escape` does not close `#inspector` (inconsistent with `popover="auto"` on `#model-disclaimer`).
  - Clicking a pin does not move focus into `#inspector` (a keyboard user must `Tab` past all remaining pins before reaching the drawer at line `684`), and closing `#inspector` does not return focus to the pin that opened it.
  - Pins use `aria-pressed` without `aria-expanded` / `aria-controls="inspector"`, and `<aside class="inspector">` has no `aria-labelledby="insTitle"`.
- **Fix:** Store `lastTriggerPin`; on `openInspector()`, set `aria-expanded="true"` on the active pin, `aria-labelledby="insTitle"` on `#inspector`, and call `insClose.focus()` (or `inspector.focus()` with `tabindex="-1"`). On `Escape` or `#insClose`, close drawer, reset `aria-expanded="false"`, and restore focus to `lastTriggerPin`.

### M2. Non-Text UI Borders Fail WCAG 1.4.11 (3:1 Contrast) on Both Palettes
- **Lines:** `13–14`, `30–31`, `285–295`, `321–330`, `474–480`, `500–510`, `590–598`
- **Standards:** WCAG 2.1 AA **1.4.11 Non-text Contrast**.
- **Computed Contrast Audit:**
  - `--border` (`#dde3ea` Light / `#dfd8ca` Warm) on `--bg-surface` (`#ffffff` / `#fcfbf8`) = **1.29:1** (Light) / **1.37:1** (Warm).
  - `--border-strong` (`#c8d1dc` Light / `#c9bfae` Warm) on `--bg-surface` = **1.54:1** (Light) / **1.76:1** (Warm).
  - Because `.btn` (`322`), `.icon-close` (`286`), `.step-chip` (`501`), and `.preset-item` (`594`) share the exact same white/cream fill as their parent container (`--bg-surface` / `--bg-canvas`), their interactive boundaries rely solely on these borders and fail the **3:1** requirement.
  - `.progress-bar` track (`--bg-subtle` on `--bg-surface`, `478`) is only **1.10:1** (Light) / **1.18:1** (Warm).
- **Fix:** Give secondary buttons/chips a subtle distinct fill (`var(--bg-subtle)`) AND strengthen `--border-strong` to `#8d99a8` (Light, ~2.85:1 on white, >=3:1 on `--bg-subtle`) or `#7c8798` (**3.6:1** on white) / `#8a7f70` (Warm, **3.7:1** on `#fcfbf8`). Keep subtle `1px` dividers (`--border`) strictly for decorative section separators.

### M3. Warm Palette Badge Contrast Razor-Thin (`4.51:1`) & `.btn-primary:hover` Uses `opacity`
- **Lines:** `35–36`, `275–283`, `343–346`
- **Standards:** WCAG 2.1 AA **1.4.3 Contrast (Minimum)**.
- **Problem:**
  - On Warm palette, `#insCode` (`color: var(--accent)` `#b45309` on `var(--accent-soft)` `#fef3c7`) measures **4.51:1** — just 0.01 above the 4.50:1 limit, and because `.inspector` uses `rgba(252, 251, 248, 0.94)` over photo pixels, dark areas behind the drawer can shift it below 4.5:1.
  - `.btn-primary:hover` (`345`) sets `opacity: 0.92`, lowering button contrast and letting background imagery bleed through white text.
- **Fix:** Darken Warm `--accent` from `#b45309` to `#92400e` (**6.28:1** on `#fef3c7`). Replace `opacity: 0.92` with explicit `--primary-hover` tokens (`#174999` Light, `#0c5e58` Warm).

### M4. Preliminary-Model Disclaimer Is Hidden and Missing on Tabs 2 & 4 (PRD M5 Gap)
- **Lines:** `707`, `720–735`, `753`, `758–782`, `788–794`
- **Reference:** `docs/PRD.md` Section 4 (M5) & Section 6 (Acceptance Criteria #1): *"Clear visible disclaimer that the model is a preliminary reconstructed visualization, not an official Perry engineering drawing"*.
- **Problem:** The disclaimer only appears inside a click-triggered popover (`ⓘ Про модель`) and that trigger is **completely missing** from Panel 2 (`.cycle-dock`) and Panel 4 (`#panel-angles`). On initial load, a client viewing a demo or screenshot sees zero indication that the 3D scene is preliminary/reconstructed.
- **Fix:** Add a compact, unobtrusive pill/caption in the viewport corner (e.g., top-left subtle badge `"Попередня 3D-модель · не креслення"` / `"Preliminary 3D model · not a drawing"` that opens `#model-disclaimer` on click), visible across all 4 tabs, or include the `ⓘ Про модель` button consistently in all tabs' docks.

### M5. Cutaway Asset (`concept3-cutaway.jpg`) Has Baked-In Fake UI Chrome Colliding with `.bottom-dock`
- **Lines:** `739–755`, asset `mockup/assets/concept3-cutaway.jpg`
- **Standards:** Nielsen #5 (Error prevention), #8 (Aesthetic & minimalist design).
- **Problem:** `concept3-cutaway.jpg` contains AI-generated fake frosted-glass sliders, rotary knob, toggles, axis gizmo, and view-cube bars along the bottom-left, bottom-right, and right edges. In Panel 3, those non-functional widgets appear directly adjacent to/behind `.bottom-dock`, inviting dead clicks and creating visual clutter.
- **Fix:** For the mockup, crop/zoom `concept3-cutaway.jpg` (`object-position` / subtle mask or regenerated clean cutaway render) so fake UI bars are excluded, leaving only the sectional dryer. Ensure `#tagDis` (`top: 82%`) has clear vertical clearance above `.bottom-dock` (`bottom: 16px`) on `720px`-tall laptop viewports (move `#tagDis` to `top: 76%` or add leader lines).

### M6. Unexplained `V/R/C/U` Jargon & Mistranslated Equipment Copy for Beginners
- **Lines:** `696`, `743–744`, `766`, `802`, `808`, `814`, `818`, `820`, `824`, `826`
- **Standards:** Nielsen #2 (Match between system and real world), #10 (Help and documentation), `docs/PRD.md` Section 10.
- **Problem:**
  - `"Перевірка джерел (V/R/C/U)"` (`696`) and `(C)`, `(V)`, `(R)` in `UNIT_DATA.evidence` expose internal engineering-register codes with zero explanation for a first-time user/client.
  - `"Бункер авторозвантаження"` (`824`) means *self-unloading*, contradicting the description (*loading dry grain into a truck*) and Pin 5 (*"Відвантаження у фуру"*).
  - `"Буферні та силоси зберігання"` (`818`) is grammatically broken Ukrainian.
  - `"~70–75% серії S"` (`743`) omits what the percentage measures (*висоти шахти* / *shaft height*).
- **Fix:**
  - Rename summary to `"Джерела та точність моделі"` / `"Sources & Model Accuracy"`, and replace bare `(V)/(R)/(C)` with readable inline tags (`Підтверджено (V)`, `Реконструйовано (R)`, `Концептуально (C)`) plus a 1-line legend inside `<details>`.
  - Rename `OUT-01` title to `"Бункер відвантаження в авто"` / `"Truck Load-Out Hopper"`.
  - Fix `STO-01` title to `"Буферні та основні силоси"` / `"Buffer & Storage Silos"`.
  - Clarify cutaway tags: `"Зона сушіння (~70–75% висоти шахти)"` / `"Drying zone (~70–75% of shaft)"`.

### M7. Missing `prefers-reduced-motion` Support
- **Lines:** `191`, `214`, `486`, `528`, `581`, `939–942`
- **Standards:** WCAG 2.1 **2.3.3 Animation from Interactions** / OS accessibility preference.
- **Problem:** No `@media (prefers-reduced-motion: reduce)` rule exists. CSS transitions (`0.14s–0.4s`) and `90ms` interval animation in Panel 2 run unconditionally.
- **Fix:** Add `@media (prefers-reduced-motion: reduce)` resetting `transition: none !important;` on `.scene-media`, `.pin`, `.active-marker`, `.quad-frame`, `.progress-value`, and step the cycle marker discretely on stage boundaries rather than continuous sliding.

### M8. Missing `aria-live` Status Announcements & Non-Interactive Progress Bar in Panel 2
- **Lines:** `474–487`, `715–726`, `919–956`
- **Standards:** WCAG 2.1 AA **4.1.3 Status Messages**; `docs/PRD.md` Section 10 (*"jump directly to any process stage along a timeline"*).
- **Problem:**
  - `.progress-bar` (`724`) is a plain `<div>` (`4px` tall), not scrubbable by mouse/keyboard and invisible to assistive tech.
  - `#cycleHint` (`725`) and `#insIsolate` (`692`) state changes aren't announced via `aria-live="polite"`.
  - Clicking `"↺ Спочатку"` (`947–950`) while paused leaves `#playBtn` saying `"▶ Продовжити"` instead of `"▶ Старт циклу"`.
- **Fix:** Replace `.progress-bar` with a styled `<input type="range" min="0" max="100" aria-label="...">` (or add `role="progressbar"` + click-to-seek), add `aria-live="polite"` to `#cycleHint`, and reset `#playBtn` label on restart when paused.

### M9. Responsive / Short-Viewport Overflow on Panel 4 & Bottom Docks (`<= 960px` and Ultrawide Short Windows)
- **Lines:** `382–398`, `409`, `550–572`, `616–621`
- **Problem:**
  - `.app` sets `overflow: hidden` (`61`), while `.angles-grid` (`550–558`) only enables `overflow-y: auto` under `@media (max-width: 960px)` (`618`). On a short wide laptop/window (e.g., `1600×700` or `1920×740`), `.sheet-box` (`1.6fr`) grows tall enough to clip top/bottom inside `.viewport`.
  - `.bottom-dock` (`382–398`) has `.dock-btn { white-space: nowrap }` (`409`) with neither `flex-wrap: wrap` nor `overflow-x: auto`, causing horizontal clipping on narrow screens (`< 580px`).
- **Fix:** Add `max-height: calc(100vh - 96px); width: auto; max-width: 100%;` to `.sheet-box img` (or `overflow-y: auto` unconditionally on `.angles-grid`), and allow `.bottom-dock` to wrap or scroll horizontally on narrow viewports (`flex-wrap: wrap; justify-content: center;` under `max-width: 720px`).

### M10. Touch/Pointer Target Size Violations (`< 24px` Height on `.seg-btn` & `<summary>`)
- **Lines:** `141–150`, `285–295`, `356–364`
- **Standards:** WCAG 2.2 SC **2.5.8 Target Size (Minimum)** (`24×24px`); comfortable pointer/touch (`>= 32–44px`).
- **Problem:**
  - `.seg-btn` (`padding: 4px 10px; font-size: 12px`, line `145`) computes to `~22–23px` height (< `24px`).
  - `details.source-details summary` (`356–364`) has `0` vertical padding (`~17px` height).
  - `.icon-close` (`289–290`) is `26×26px` — technically passes 24px, but tight next to the drawer corner.
- **Fix:** Increase `.seg-btn` to `min-height: 28px; padding: 5px 11px;`, `details.source-details summary` to `min-height: 32px; padding: 6px 0;`, and `.icon-close` to `32px × 32px`.

### M11. Unconnected State & Silent Errors (`#insIsolate`, `#fsBtn`, Image `onerror`)
- **Lines:** `692`, `705`, `901`, `907–910`
- **Standards:** Nielsen #1 (Status visibility), #9 (Error recovery).
- **Problem:**
  - `#insIsolate` (`"Показати окремо"`) only calls `setDryerOnly(true)` and never shows active/pressed feedback or lets the user un-isolate from the drawer.
  - `#fsBtn` swallows `requestFullscreen()` rejections silently (`.catch(() => {})`) and never updates its label/state when fullscreen changes (`fullscreenchange` event).
  - No `onerror` fallback exists if scene images fail to load.
- **Fix:** Sync `#insIsolate` `aria-pressed` and toggle behavior with `#scopeBtn`; listen to `fullscreenchange` to update `#fsBtn` label & `aria-pressed` (and show a polite notice if fullscreen is blocked); add clean `onerror` placeholder state on `.scene-media`.

---

## 3. Minor Findings (Polish, Consistency & Craft)

1. **Missing `<h1>` & Heading Hierarchy Skip (`637`, `689`, `789`):** Document has no `<h1>` (brand uses `<span class="brand-name">`), inspector uses `<h2>`, popover uses `<h3>`. Add a visually-hidden `<h1>` or promote topbar/panel headings consistently (`<h2>` inside popover too).
2. **`.quad-frame` Hardcoded Light-Blue Tint (`579`):** `background: rgba(29, 91, 191, 0.08)` stays cobalt blue even in Warm palette (`--primary: #0f766e`). Use `color-mix(in srgb, var(--primary) 10%, transparent)` so it adapts automatically to both palettes.
3. **Warm Palette Active Chip Color Pairing (`36`, `512–516`, `600–603`):** `.step-chip[aria-current="step"]` and `.preset-item[aria-pressed="true"]` pair `--accent-soft` (`#fef3c7` amber cream) with `--primary` (`#0f766e` teal border), which looks visually discordant compared to Light palette. Introduce a dedicated `--primary-soft` token (`#eaf1fc` Light / `#e6f4f1` Warm) for primary-selected surfaces while reserving `--accent-soft` for the code badge.
4. **Cutaway Flow Buttons Lack Color Swatch Association (`749–751` vs `546–547`):** `#tagDry` (`#d97706`) and `#tagCool` (`#0891b2`) have color-coded left borders, but `"Тепле повітря"` and `"Холодне повітря"` dock buttons have no matching indicator dot. Adding a `8px` color dot helps beginners connect the toggles to the zones instantly.
5. **No Preset Group Semantics in Tab 4 (`764–781`):** `.preset-list` has no `role="group" aria-label="..."`, and `.preset-item` uses `aria-pressed` for 1-of-4 radio-like selection (`aria-current="true"` or `role="radiogroup"` is cleaner).
6. **Persistent `<details>` Open State Across Unit Switches (`695`, `869–878`):** Switching from unit A (with sources expanded) to unit B keeps `<details>` open. Decide intentionally: either reset `details.open = false` on unit switch in customer mode or keep it open only when engineering inspection is active.
7. **Equipment ID Mismatch vs `docs/PRD.md` (`799`, `817`, `823` vs `PRD.md` line `15`):** `PRD.md` / `ARCHITECTURE.md` register `DRY-01`, `AIR-01`, `DIS-01`, `ASP-01`, `TRN-01`, `CTRL-01`, `STR-01`, whereas Mockup 2 introduces `IN-01`, `STO-01`, `OUT-01`. Align IDs in `docs/ARCHITECTURE.md` / `src/data/equipment.ts` before building Phase 2.
8. **Tab 4 Copy Jargon (`766`) & Palette Switcher Placement (`648–651`):** Change `"3/4 вигляд"` to `"Загальний вигляд (3/4)"` for beginners, and confirm whether `"Світла / Тепла"` palette switcher is needed in the final customer presentation header or only during design review.

---

## 4. Prioritized Fix Checklist (Before Transitioning to Three.js / React App)

| Priority | Item | Effort |
|---|---|---|
| **P0** | Complete bilingual `DICT` + `UNIT_DATA` + `CYCLE_STEPS` + `lang` attribute + ARIA/alt translations (`C1`) | M |
| **P0** | Add `:focus-visible` ring, roving `tabindex`, `ArrowLeft/Right/Home/End`, `aria-controls` on tabs (`C2`) | S |
| **P0** | Add `Escape` close, focus trap/return, `aria-expanded` on `#inspector` & pins (`M1`) | S |
| **P0** | Fix pin tracking during `dryer-only` zoom and prevent `#inspector` overlap with pins 4–5 (`C3`) | M |
| **P1** | Fix WCAG 1.4.11 border/surface contrast (`--border-strong`), Warm `--accent` (`#92400e`), and `--primary-hover` (`M2`, `M3`) | S |
| **P1** | Make preliminary-model disclaimer visible across all tabs (`M4`) & crop fake UI from `concept3-cutaway.jpg` (`M5`) | S |
| **P1** | Fix beginner copy (`V/R/C/U` plain legend, `Бункер відвантаження в авто`, `STO-01` grammar) (`M6`) | S |
| **P1** | Add `@media (prefers-reduced-motion: reduce)` (`M7`), scrubbable progress bar + `aria-live` (`M8`), target sizes >=28px (`M10`) | M |
| **P2** | Fix short-viewport overflow in `.angles-grid` and `.bottom-dock` wrapping (`M9`), sync `#insIsolate`/`#fsBtn` (`M11`), `--primary-soft` token (`Minor #3`) | S |
