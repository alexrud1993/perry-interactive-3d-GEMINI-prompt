import type { ZoneId } from "../cutaway/constants";
import type { EvidenceStatus } from "../data/equipment";

export type Language = "uk" | "en";

export type AppTab = "complex" | "cycle" | "inside" | "angles";

export type PlantViewId =
  | "aerial"
  | "plan"
  | "intake"
  | "rear"
  | "elevator"
  | "dryer"
  | "storage"
  | "dispatch";

export type StudioPlateId = "aerial" | "plan" | "intake" | "rear";

export interface UiDictionary {
  pageTitle: string;
  pageHeading: string;
  brandTagline: string;
  antekAlt: string;
  loadingScene: string;
  fnHeading: string;
  fnPrincipleHeading: string;
  btnMotionOn: string;
  btnMotionPaused: string;
  snapshotSaved: string;
  partnerBanner: string;
  tablistAria: string;
  langGroupAria: string;
  prevUnitAria: string;
  nextUnitAria: string;
  prevStageAria: string;
  nextStageAria: string;
  closeAria: string;
  sliderAria: string;
  cutawaySliderAria: string;
  anglesGroupAria: string;
  tabComplex: string;
  tabCycle: string;
  tabInside: string;
  tabAngles: string;
  prelimBadge: string;
  popTitle: string;
  popBody: string;
  btnClose: string;
  btnPlantCutaway: string;
  btnFlowPath: string;
  btnPlantAir: string;
  btnOpenCutawayChip: string;
  btnOpenCutawayCta: string;
  btnBackToComplex: string;
  cutawayContextNote: string;
  floatingDryerPin: string;
  btnPhotoPanels: string;
  photoPopoverTitle: string;
  photoPopoverDesc: string;
  btnSaveLivePng: string;
  btnDownload4kItem: string;
  btnSnapshot: string;
  btnResetCam: string;
  btnFullscreen: string;
  btnExitFullscreen: string;
  btnFocusUnit: string;
  btnFocusZone: string;
  btnShowAll: string;
  btnSources: string;
  specsHeading: string;
  legendNote: string;
  btnStart: string;
  btnResume: string;
  btnPause: string;
  btnRestart: string;
  cycleSpeedLabel: string;
  cycleAutoCam: string;
  hintPlaying: string;
  hintPaused: string;
  cutawayLabel: string;
  cutGrain: string;
  cutAir: string;
  cutPins: string;
  cutOrbit: string;
  cutDof: string;
  qualityLabel: string;
  qualityAuto: string;
  qualityHigh: string;
  qualityEco: string;
  cutZones: Record<ZoneId, string>;
  cutPinLabels: Record<ZoneId, string>;
  anglesModeLive: string;
  anglesModeStudio: string;
  anglesDownload4k: string;
  angles: Record<StudioPlateId, { title: string; desc: string }>;
  controlsHint: string;
  cleanView: string;
  exitCleanView: string;
  labelsOn: string;
  labelsOff: string;
  sheetExpand: string;
  sheetCollapse: string;
  quickUnitsLabel: string;
  cutZonesGroupAria: string;
  fsBlocked: string;
  webglFallbackTitle: string;
  webglFallbackBody: string;
  evidenceLabels: Record<EvidenceStatus, string>;
}

export const TRANSLATIONS: Record<Language, UiDictionary> = {
  uk: {
    pageTitle: "Perry 3D — Антекстрой · Зерносушильний комплекс",
    pageHeading: "Perry в Україні (ТОВ Антекстрой) — Інтерактивна 3D-демонстрація комплексу",
    brandTagline: "PERRY в Україні · ТОВ «Антекстрой»",
    antekAlt: "ТОВ Антекстрой",
    loadingScene: "Завантаження 3D-комплексу…",
    fnHeading: "Призначення",
    fnPrincipleHeading: "Призначення та принцип",
    btnMotionOn: "Пауза руху",
    btnMotionPaused: "Відновити рух",
    snapshotSaved: "Збережено PNG-знімок 3D-сцени",
    partnerBanner:
      "PERRY в Україні — ТОВ «Антекстрой» успішно представляє в Україні одного зі світових лідерів у галузі виробництва зернового обладнання.",
    tablistAria: "Режими огляду",
    langGroupAria: "Вибір мови",
    prevUnitAria: "Попередній вузол",
    nextUnitAria: "Наступний вузол",
    prevStageAria: "Попередній етап циклу",
    nextStageAria: "Наступний етап циклу",
    closeAria: "Закрити картку",
    sliderAria: "Таймлайн циклу роботи",
    cutawaySliderAria: "Глибина розрізу панелей сушарки",
    anglesGroupAria: "Ракурси камери",
    tabComplex: "Огляд комплексу",
    tabCycle: "Цикл роботи",
    tabInside: "Всередині сушарки",
    tabAngles: "Ракурси та 4K",
    prelimBadge: "ⓘ Про модель · PERRY / Антекстрой",
    popTitle: "Інженерна 3D-демонстрація комплексу Perry",
    popBody:
      "Комплекс відтворює технологічний ланцюг Perry серії Savannah (S-Series): механізоване приймання, аспіратор AC-60 із циклоном, вуличну шахтну сушарку (BS6399 / BS5950), норії, скребкові конвеєри та вентильовані силоси. Режим «Всередині сушарки» показує детальну внутрішню інженерну схему цієї ж серії з конусними коробами 1,6 мм без поличок і шиберним вивантаженням. Візуалізація не замінює індивідуальне робоче креслення майданчика.",
    btnClose: "Зрозуміло",
    btnPlantCutaway: "Розріз комплексу",
    btnFlowPath: "Потік зерна",
    btnPlantAir: "Потоки повітря",
    btnOpenCutawayChip: "Всередину сушарки →",
    btnOpenCutawayCta: "Відкрити 3D-розріз цієї сушарки →",
    btnBackToComplex: "← Назад до комплексу",
    cutawayContextNote:
      "Інженерна схема-розріз вуличної сушарки Perry Savannah (S-Series): конусні короби 1,6 мм, 70% сушіння / 30% охолодження",
    floatingDryerPin: "Сушарка Perry S-Series · Відкрити розріз →",
    btnPhotoPanels: "Завантажити фотопанелі (4K)",
    photoPopoverTitle: "Завантажити студійні 4K-фотопанелі комплексу",
    photoPopoverDesc:
      "Оберіть готовий студійний 4K-рендер для презентації замовнику або збережіть поточний живий 3D-ракурс у PNG:",
    btnSaveLivePng: "Зберегти поточний 3D-ракурс (PNG)",
    btnDownload4kItem: "Завантажити 4K JPEG",
    btnSnapshot: "Зберегти 3D-кадр (PNG)",
    btnResetCam: "Скинути вид",
    btnFullscreen: "На весь екран",
    btnExitFullscreen: "Вийти з повного екрана",
    btnFocusUnit: "↺ Центрувати вузол",
    btnFocusZone: "↺ Центрувати зону",
    btnShowAll: "Весь комплекс",
    btnSources: "Джерела та точність даних",
    specsHeading: "Технічні параметри (Perry UK)",
    legendNote:
      "V — підтверджено офіційними брошурами й сайтом Perry · R — реконструйовано за фото · C — концептуальна схема.",
    btnStart: "Почати цикл",
    btnResume: "Продовжити",
    btnPause: "Пауза",
    btnRestart: "На початок",
    cycleSpeedLabel: "Швидкість",
    cycleAutoCam: "Автокамера",
    hintPlaying: "Цикл активний — пауза фіксує кадр у будь-яку мить",
    hintPaused: "На паузі — вільне обертання 3D-камери",
    cutawayLabel: "Розріз",
    cutGrain: "Зерно",
    cutAir: "Повітря",
    cutPins: "3D-мітки",
    cutOrbit: "Автооберт",
    cutDof: "Фокус DOF",
    qualityLabel: "Графіка",
    qualityAuto: "Авто",
    qualityHigh: "Макс",
    qualityEco: "Еко",
    cutZones: {
      overview: "Загалом",
      buffer: "1. Верхній буфер",
      drying: "2. Сушіння (~70%)",
      cooling: "3. Охолодження (~30%)",
      discharge: "4. Вивантаження",
      heat: "5. Теплогенератор",
      fans: "6. Вентилятори",
    },
    cutPinLabels: {
      overview: "Сушарка Perry",
      buffer: "Верхній буфер зерна",
      drying: "Зона сушіння (~70%)",
      cooling: "Зона охолодження (~30%)",
      discharge: "Шибери і конвеєр",
      heat: "Теплогенератор",
      fans: "Осьові вентилятори",
    },
    anglesModeLive: "Жива 3D-камера",
    anglesModeStudio: "Студійні 4K-рендери",
    anglesDownload4k: "Завантажити 4K фотопанель (JPEG)",
    angles: {
      aerial: {
        title: "1. Загальний вигляд (3/4)",
        desc: "Весь комплекс від приймання фури до силосів і відвантаження.",
      },
      plan: {
        title: "2. План зверху",
        desc: "Маршрут зерна та розміщення обладнання на бетонній плиті.",
      },
      intake: {
        title: "3. Біля завальної ями",
        desc: "Ракурс із рівня очей поруч із розвантаженням зерновоза.",
      },
      rear: {
        title: "4. Інженерна сторона",
        desc: "Вентилятори сушарки, повітряні пленуми, пальник і ПЛК.",
      },
    },
    controlsHint: "Клік по вузлу або мітці — опис і параметри · Обертання й зум — мишею або жестами",
    cleanView: "Чистий перегляд 3D-сцени",
    exitCleanView: "Повернути інтерфейс",
    labelsOn: "Мітки: увімкнено",
    labelsOff: "Мітки: вимкнено",
    sheetExpand: "Розгорнути панель керування",
    sheetCollapse: "Згорнути панель керування",
    quickUnitsLabel: "Швидкий вибір вузлів комплексу",
    cutZonesGroupAria: "Зони сушарки у розрізі",
    fsBlocked: "Повноекранний режим заблоковано браузером.",
    webglFallbackTitle: "Не вдалося запустити 3D-сцену",
    webglFallbackBody: "Перевірте підтримку WebGL у браузері та оновіть сторінку.",
    evidenceLabels: {
      verified: "Підтверджено (V)",
      reconstructed: "Реконструйовано (R)",
      conceptual: "Концептуально (C)",
      unknown: "Не уточнено (U)",
    },
  },
  en: {
    pageTitle: "Perry 3D — Antekstroy · Grain Drying Complex",
    pageHeading: "Perry in Ukraine (Antekstroy LLC) — Interactive 3D Plant Showcase",
    brandTagline: "PERRY Ukraine · Antekstroy LLC",
    antekAlt: "Antekstroy LLC",
    loadingScene: "Loading 3D complex…",
    fnHeading: "Function",
    fnPrincipleHeading: "Engineering Principle",
    btnMotionOn: "Pause Motion",
    btnMotionPaused: "Resume Motion",
    snapshotSaved: "Saved 3D PNG snapshot",
    partnerBanner:
      "PERRY in Ukraine — Antekstroy LLC officially represents one of the world leaders in grain drying and handling equipment.",
    tablistAria: "View modes",
    langGroupAria: "Language selection",
    prevUnitAria: "Previous unit",
    nextUnitAria: "Next unit",
    prevStageAria: "Previous cycle stage",
    nextStageAria: "Next cycle stage",
    closeAria: "Close card",
    sliderAria: "Work cycle timeline",
    cutawaySliderAria: "Dryer cutaway depth",
    anglesGroupAria: "Camera presets",
    tabComplex: "Complex View",
    tabCycle: "Work Cycle",
    tabInside: "Inside Dryer",
    tabAngles: "Views & 4K",
    prelimBadge: "ⓘ About Model · PERRY / Antekstroy",
    popTitle: "Perry Engineering 3D Complex Showcase",
    popBody:
      "Demonstrates the Perry Savannah (S-Series) technological chain: mechanical intake, AC-60 aspirator with cyclone, outdoor mixed-flow shaft dryer (BS6399 / BS5950), bucket elevators, chain conveyors, and ventilated silos. 'Inside Dryer' shows the detailed internal engineering cutaway of the same Savannah S-Series architecture (1.6 mm ledge-free tapered ducts and shutter discharge). Does not replace site-specific CAD drawings.",
    btnClose: "Got it",
    btnPlantCutaway: "Plant Cutaway",
    btnFlowPath: "Grain Flow",
    btnPlantAir: "Airflow",
    btnOpenCutawayChip: "Inside Dryer →",
    btnOpenCutawayCta: "Open 3D Cutaway of This Dryer →",
    btnBackToComplex: "← Back to Complex",
    cutawayContextNote:
      "Internal engineering cutaway of the outdoor Perry Savannah (S-Series) dryer: 1.6 mm tapered ducts, 70% drying / 30% cooling",
    floatingDryerPin: "Perry S-Series Dryer · Open Cutaway →",
    btnPhotoPanels: "Download Photo Panels (4K)",
    photoPopoverTitle: "Download 4K Studio Photo Panels",
    photoPopoverDesc:
      "Download a high-resolution 4K studio render for client presentations or capture your live 3D angle as PNG:",
    btnSaveLivePng: "Save Current 3D Angle (PNG)",
    btnDownload4kItem: "Download 4K JPEG",
    btnSnapshot: "Save 3D Frame (PNG)",
    btnResetCam: "Reset View",
    btnFullscreen: "Fullscreen",
    btnExitFullscreen: "Exit Fullscreen",
    btnFocusUnit: "↺ Re-center Unit",
    btnFocusZone: "↺ Re-center Zone",
    btnShowAll: "Full Complex",
    btnSources: "Sources & Data Accuracy",
    specsHeading: "Technical Parameters (Perry UK)",
    legendNote:
      "V — verified via official Perry brochures & website · R — reconstructed from photos · C — conceptual layout.",
    btnStart: "Start Cycle",
    btnResume: "Resume",
    btnPause: "Pause",
    btnRestart: "Restart",
    cycleSpeedLabel: "Speed",
    cycleAutoCam: "Auto-Cam",
    hintPlaying: "Cycle playing — pause anytime to freeze and orbit freely",
    hintPaused: "Paused — free 3D camera orbit",
    cutawayLabel: "Cutaway",
    cutGrain: "Grain",
    cutAir: "Airflow",
    cutPins: "3D Pins",
    cutOrbit: "Auto-Orbit",
    cutDof: "Focus DOF",
    qualityLabel: "Graphics",
    qualityAuto: "Auto",
    qualityHigh: "Max",
    qualityEco: "Eco",
    cutZones: {
      overview: "Overview",
      buffer: "1. Top Buffer",
      drying: "2. Drying (~70%)",
      cooling: "3. Cooling (~30%)",
      discharge: "4. Discharge",
      heat: "5. Burner",
      fans: "6. Axial Fans",
    },
    cutPinLabels: {
      overview: "Perry Dryer",
      buffer: "Buffer Hopper",
      drying: "Drying Zone (~70%)",
      cooling: "Cooling Zone (~30%)",
      discharge: "Shutters & Conveyor",
      heat: "Burner & Plenum",
      fans: "Axial Exhaust Fans",
    },
    anglesModeLive: "Live 3D Camera",
    anglesModeStudio: "4K Studio Renders",
    anglesDownload4k: "Download 4K Photo Panel (JPEG)",
    angles: {
      aerial: {
        title: "1. Overview (3/4 View)",
        desc: "Complete complex from truck intake to silos and load-out.",
      },
      plan: {
        title: "2. Top Site Plan",
        desc: "Clear overview of grain routing on the flat concrete pad.",
      },
      intake: {
        title: "3. Intake Pit Perspective",
        desc: "Eye-level view next to the tipping grain truck.",
      },
      rear: {
        title: "4. Engineering Rear Side",
        desc: "Dryer axial fans, air plenums, burner, and PLC cabinet.",
      },
    },
    controlsHint: "Click any unit or pin — specs & details · Drag or pinch to orbit & zoom",
    cleanView: "Clean 3D view",
    exitCleanView: "Restore interface",
    labelsOn: "Labels: on",
    labelsOff: "Labels: off",
    sheetExpand: "Expand controls panel",
    sheetCollapse: "Collapse controls panel",
    quickUnitsLabel: "Quick complex unit selector",
    cutZonesGroupAria: "Dryer cutaway zones",
    fsBlocked: "Fullscreen mode was blocked by the browser.",
    webglFallbackTitle: "Unable to initialize 3D viewport",
    webglFallbackBody: "Please ensure WebGL is enabled in your browser and reload.",
    evidenceLabels: {
      verified: "Verified (V)",
      reconstructed: "Reconstructed (R)",
      conceptual: "Conceptual (C)",
      unknown: "Unknown (U)",
    },
  },
};
