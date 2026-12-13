# Evidence Register — Perry Interactive 3D

Every technical fact, proportion, and visual element in this project is tracked against verifiable sources and classified using the Build Pack evidence scale:

| Code | Classification | Meaning |
|---|---|---|
| **V** | Verified | Directly supported by an official Perry or reliable primary source |
| **R** | Reconstructed | Geometry or arrangement inferred from available images and descriptions |
| **C** | Conceptual | Simplified element used to explain an engineering principle |
| **U** | Unknown | Exact specification/dimension not yet established in public sources |

---

## 1. Source Register

| Source | Exact URL / Path | Access Date | Facts Supported | Limitations |
|---|---|---|---|---|
| **Perry Shostak S219 Case Study** (Roman Belikov, 30.09.2021) | `https://perry.in.ua/case-studies-new/shostak-s219` | 2026-12-12 | Reference customer Serhii Shostak, Lviv region, Ukraine (2021); Perry **S219** shaft grain dryer (stated 30 t/h); integrated **AC-60** pre-cleaning aspirators removing dust/chaff/husks before high-temperature zone for fire safety on sunflower & soy; **60 t/h** grain handling line; crops: corn, sunflower, soy | Does not contain CAD drawings, exact exterior dimensions, or full site layout plan |
| **Perry Official S-Series Grain Dryers** | `https://perry.in.ua/products-dir/grain-dryers-s` | 2026-12-12 | Continuous gravity mixed-flow principle; top buffer/reserve section; internal conical/biconical air distribution ducts; upper **70–75%** drying zone and lower **25–30%** cooling zone (cooling to +10 °C above ambient to prevent thermal shock); smooth interior shaft without ledges/bolts; hot-dip galvanized steel body; single- or double-shaft modular options; controlled discharge mechanism; PLC / Grain Sentry automation | Series-level description (5 to 500+ t/h industrial range); proportions and construction details are not automatically S219-specific dimensions |
| **Perry Official Pre-Cleaning Aspirators** | `https://perry.in.ua/products-dir/aspirator-cleaners` | 2026-12-12 | Gravity cross-flow air separation removing dust, chaff, husks, awns before dryer; nominal capacities **30 / 60 / 150 t/h** (120 t/h in tandem 2x60); galvanized steel body for exterior tower/gallery mounting; polycarbonate inspection panels; adjustable baffles/valves | Does not provide CAD geometry or exact mounting dimensions for AC-60 |
| **Perry Official Conveyors, Elevators & Automation** | `https://perry.in.ua/products-dir/industrial-conveyors`, `https://perry.in.ua/products-dir/industrial-elevators`, `https://perry.in.ua/products-dir/plant-control-panels` | 2026-12-12 | Perry bucket elevators, chain/belt conveyors, and plant PLC control panels form the integrated handling and automation ecosystem | General product-line context; does not define Shostak site conveyor routing |
| **Antekstroy Official Website** | `https://antek-stroy.com.ua/ua/` | 2026-12-12 | Official Perry partner/integrator in Ukraine delivering turnkey grain drying complexes, elevators, Perry bucket elevators, Perry chain conveyors, and Westrup cleaners | General integrator capabilities; no S219 CAD specs |
| **Sales Process Presentation (Local PDF)** | `D:\Work Projekts\Antekstroy\Етапи продажу елеваторного обладнання.pdf` | 2026-12-12 | B2B 10-stage sales cycle and 4+ decision-makers (owner, engineer, agronomist, CFO). Stage 3 technological chain (`Завальна яма -> Скальператор/аспіратор -> Зерносушарка -> Зберігання` + elevators/conveyors/automation). Page 7 visual reference for Perry complex cues: galvanized steel tower, Perry blue upper signage/accents, circular side fan housings, exterior air ducting, catwalk platforms, twin-shaft/modular industrial profile | Presentation visual render; not a dimensional engineering drawing of Shostak S219 |
| **Perry Official Brochure — Continuous Mixed Flow Grain Driers (Editions 1 & 2, 24 pp.)** | User-supplied official Perry of Oakley PDFs (`Continuous Mixed Flow Grain Driers` & 2022+ updated edition) | 2026-12-13 | **Savannah Series** (`S2`–`S8` single 2–8 m, up to 12 m dual column, 5–150 t/h) built to **BS6399 & BS5950**; **1.6 mm** galvanized ledge-free column & tapered air ducts; **25–30%** ground-adjustable cooling section; **pneumatic shutter discharge** with phosphor-bronze bushes (roller discharge on Mistral); **axial flow fans** (front or vertical) with VFD inverter control, pneumatic shutters, **CentriKleen** (up to 95% dust, Ø1.0/1.25 m, Harper Adams verified), **LGCRS** chaff recovery; **Hot Air Recirculation** (16–24% theoretical saving); **12" PLC Touch Screen** + **The Grain Sentry (NIR)** + linear **Fire Detection** cable; official capacity & dimension tables (`*A` height: 19-zone = `13,443 mm`, 550 mm/zone; `*B` width: S2 `2,180 mm`..S8 `8,180 mm`; depth `5,513 mm`; leg clearance `1,056 mm`) | `S2` table lists `S206`–`S217` (`2,180 mm` width, `S217` = `12,343 mm`), while 19-zone height `13,443 mm` is printed for `S319`–`S819` |
| **Perry Official Brochure — Customer Case Studies (30 pp.) & UK Website** | User-supplied official Perry PDF (`Customer Case Studies`) + `https://perryofoakley.co.uk/` | 2026-12-13 | Real installations: **S610** (Lions Den: 20 t/h maize 18%→13% at 110 °C, 46 kW, 3 fans, 2 burners), **AC60** (60 t/h) & **AC150** (150 t/h, 22 kW inverter fan) aspirator pre-cleaners with cyclone, **Model 220** belt & bucket elevators (up to 1,000 t/h, ATEX explosion relief panels, under-speed sensors, EP nitrile belts, slatted pulleys), **FC/FE** curved & flow-and-return chain & flight conveyors (8–1,000 t/h, zero metal-to-metal contact, flat concrete pad installation), storage silos up to 11,000 t | Individual customer layouts vary per site |

---

## 2. Equipment Evidence Mapping (Initial Prototype v0.1)

| ID | Equipment Unit | Status | Basis & Visual/Engineering Notes |
|---|---|---|---|
| `DRY-01` | Perry S-series dryer (S219 reference) | **R** (Reconstructed) | Exterior galvanized tower proportions, buffer/drying/cooling sections, and Perry blue accent panels reconstructed from `grain-dryers-s` + page 7 reference. Exact S219 L×W×H dimensions are **U** (stored parametrically in `dimensions.ts`). |
| `DRY-02` | Dryer internal grain column | **C** (Conceptual) | Vertical gravity-flow grain column split into drying (~70–75%) and cooling (~25–30%) zones per S-series principle. Simplified for cutaway explanation; exact internal S219 baffle spacing is **U**. |
| `AIR-01` | Air distribution system (ducts & plenums) | **C / R** | Conceptual inverted conical/biconical air boxes inside the shaft + reconstructed supply/exhaust side plenums based on S-series description and visual references. |
| `AIR-02` | Fans and heat source | **R / C** | Circular side fan housings and burner/heat-source placeholder units placed on the air-system side; exact fan counts, kW ratings, and burner model for S219 are **U** (not fabricated). |
| `DIS-01` | Grain discharge mechanism | **R / C** | Lower hopper and controlled discharge blockout at the base of the cooling zone; exact roller/pneumatic mechanism details for S219 are **U**. |
| `ASP-01` | AC-60 pre-cleaning aspirator | **R** (Reconstructed) | Positioned upstream of dryer inlet per `shostak-s219` and `aspirator-cleaners` (60 t/h model with inspection window cues); exact CAD dimensions are **U**. |
| `TRN-01` | Grain handling line (elevators & conveyors) | **C / R** | Modular bucket elevator tower, top chain conveyor/galley, and discharge conveyor representing 60 t/h Perry transport context; exact Shostak site layout is **U**. |
| `CTRL-01` | Automation & control cabinet | **C** | Placeholder PLC/Grain Sentry control enclosure near dryer base; schematic representation only. |
| `STR-01` | Support frame & access | **R / C** | Structural steel legs/base frame and simplified maintenance platform/ladder cues; exact structural steel drawings are **U**. |
