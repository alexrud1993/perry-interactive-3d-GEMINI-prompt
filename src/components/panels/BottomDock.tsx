import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import type { ZoneId } from "../../cutaway/constants";
import { BottomSheetHandle } from "./BottomSheetHandle";
import { PROCESS_STAGES, getStageForProgress } from "../../data/process";
import { TRANSLATIONS, type StudioPlateId } from "../../i18n/translations";
import { useAppState, type CycleSpeed } from "../../state/AppStateContext";

const QUICK_UNITS = [
  { id: "IN-01", label: { uk: "1. Приймання", en: "1. Intake" } },
  { id: "ASP-01", label: { uk: "2. Очищення AC-60", en: "2. AC-60" } },
  { id: "DRY-01", label: { uk: "3. Сушарка S219", en: "3. S219 Dryer" } },
  { id: "TRN-01", label: { uk: "4. Норії", en: "4. Elevators" } },
  { id: "STO-01", label: { uk: "5. Силоси", en: "5. Silos" } },
  { id: "OUT-01", label: { uk: "6. Відвантаження", en: "6. Load-Out" } },
  { id: "CTRL-01", label: { uk: "7. ПЛК / Sentry", en: "7. PLC / Sentry" } },
] as const;

const PLATE_ORDER: StudioPlateId[] = ["aerial", "plan", "intake", "rear"];

const CUTAWAY_ZONE_ORDER: ZoneId[] = [
  "overview",
  "buffer",
  "drying",
  "cooling",
  "discharge",
  "heat",
  "fans",
];

const CYCLE_SPEEDS: CycleSpeed[] = [0.5, 1, 1.5, 2];

function IconDownloadPhoto() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="3" y="3" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 13-4.5-4.5L9 16" />
      <path d="M12 17v5" />
      <path d="m9 19.5 3 2.5 3-2.5" />
    </svg>
  );
}

function IconStudioGallery() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-5-5L5 20" />
    </svg>
  );
}

function IconCameraSave() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

export function BottomDock() {
  const {
    language,
    activeTab,
    sheetState,
    selectedId,
    selectEquipment,
    plantViewRequest,
    focusPlantView,
    resetPlantCamera,
    siloCutaway,
    toggleSiloCutaway,
    showPlantFlow,
    togglePlantFlow,
    showPlantAirflow,
    togglePlantAirflow,
    plantPlaying,
    togglePlantPlaying,
    openDryerCutawayFromPlant,
    studioPlate,
    setStudioPlate,
    captureSnapshot,
    cyclePlaying,
    startedOnce,
    cycleProgress,
    cycleSpeed,
    setCycleSpeed,
    cycleAutoCam,
    toggleCycleAutoCam,
    toggleCyclePlaying,
    restartCycle,
    setCycleProgress,
    jumpToStage,
    stepCycleStage,
    cutawayAmount,
    setCutawayAmount,
    cutawayRunning,
    toggleCutawayRunning,
    cutawayAirflow,
    toggleCutawayAirflow,
    cutawayGrain,
    toggleCutawayGrain,
    cutawayPins,
    toggleCutawayPins,
    cutawayAutoOrbit,
    toggleCutawayAutoOrbit,
    selectedCutawayZone,
    cutawayZoneRequest,
    focusCutawayZone,
    announce,
  } = useAppState();

  const t = TRANSLATIONS[language];
  const [isFullscreen, setIsFullscreen] = useState(false);
  const angleBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => announce(t.fsBlocked));
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // 1. TAB: GENERAL COMPLEX VIEW
  if (activeTab === "complex") {
    return (
      <>
        <div className="bottom-dock-wrap" data-sheet-state={sheetState}>
          <BottomSheetHandle />
          <div className="quick-strip" role="group" aria-label={t.quickUnitsLabel}>
            {QUICK_UNITS.map((u) => (
              <button
                key={u.id}
                type="button"
                className="quick-chip"
                aria-pressed={selectedId === u.id}
                onClick={() => selectEquipment(u.id, true)}
              >
                {u.label[language]}
              </button>
            ))}
            <button
              type="button"
              className="quick-chip quick-chip-cta"
              onClick={() => openDryerCutawayFromPlant("overview")}
            >
              {t.btnOpenCutawayChip}
            </button>
          </div>

          <div className="bottom-dock">
            <button
              type="button"
              className="dock-btn"
              aria-pressed={!plantPlaying}
              onClick={togglePlantPlaying}
            >
              {plantPlaying ? t.btnMotionOn : t.btnMotionPaused}
            </button>
            <button
              type="button"
              className="dock-btn"
              aria-pressed={siloCutaway}
              onClick={toggleSiloCutaway}
            >
              {t.btnPlantCutaway}
            </button>
            <button
              type="button"
              className="dock-btn"
              aria-pressed={showPlantFlow}
              onClick={togglePlantFlow}
            >
              <span className="swatch-dot" style={{ background: "#ca8a04" }} aria-hidden="true" />
              <span>{t.btnFlowPath}</span>
            </button>
            <button
              type="button"
              className="dock-btn"
              aria-pressed={showPlantAirflow}
              onClick={togglePlantAirflow}
            >
              <span className="swatch-dot" style={{ background: "#dc2626" }} aria-hidden="true" />
              <span className="swatch-dot" style={{ background: "#0284c7" }} aria-hidden="true" />
              <span>{t.btnPlantAir}</span>
            </button>

            <span className="dock-sep" aria-hidden="true" />

            <button
              type="button"
              className="dock-btn dock-btn-photo"
              {...({ popovertarget: "photo-panels-popover" } as Record<string, string>)}
            >
              <IconDownloadPhoto />
              <span>{t.btnPhotoPanels}</span>
            </button>

            <button type="button" className="dock-btn" onClick={resetPlantCamera}>
              {t.btnResetCam}
            </button>
            <button
              type="button"
              className="dock-btn"
              aria-pressed={isFullscreen}
              onClick={handleFullscreen}
            >
              {isFullscreen ? t.btnExitFullscreen : t.btnFullscreen}
            </button>
          </div>
        </div>

        {/* Native Top-Layer Popover for Downloading 4K Studio Photo Panels & Live 3D PNG */}
        <div
          id="photo-panels-popover"
          className="photo-popover"
          aria-labelledby="photoPopTitle"
          {...({ popover: "auto" } as Record<string, string>)}
        >
          <div className="photo-popover-head">
            <h3 id="photoPopTitle">{t.photoPopoverTitle}</h3>
            <button
              type="button"
              className="icon-btn"
              aria-label={t.closeAria}
              {...({
                popovertarget: "photo-panels-popover",
                popovertargetaction: "hide",
              } as Record<string, string>)}
            >
              &times;
            </button>
          </div>
          <p className="photo-popover-desc">{t.photoPopoverDesc}</p>

          <div className="photo-popover-grid">
            {PLATE_ORDER.map((id) => (
              <div key={id} className="photo-card">
                <img
                  src={`${import.meta.env.BASE_URL}views/${id}-496.webp`}
                  srcSet={`${import.meta.env.BASE_URL}views/${id}-496.webp 496w, ${import.meta.env.BASE_URL}views/${id}-816.webp 816w`}
                  sizes="(max-width: 960px) calc(100vw - 68px), 310px"
                  alt={t.angles[id].title}
                  width={496}
                  height={310}
                  loading="lazy"
                />
                <div className="photo-card-body">
                  <strong>{t.angles[id].title}</strong>
                  <a
                    href={`${import.meta.env.BASE_URL}views/${id}.jpg`}
                    download={`Perry-Complex-${id}-4K.jpg`}
                    className="btn btn-primary photo-dl-link"
                  >
                    <IconDownloadPhoto />
                    <span>{t.btnDownload4kItem}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="photo-popover-foot">
            <button type="button" className="btn" onClick={captureSnapshot}>
              <IconCameraSave />
              <span>{t.btnSaveLivePng}</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  // 2. TAB: WORK CYCLE WITH SPEED & FLOW REGULATION
  if (activeTab === "cycle") {
    const currentStage = getStageForProgress(cycleProgress);
    const playLabel = cyclePlaying
      ? t.btnPause
      : startedOnce && cycleProgress > 0
      ? t.btnResume
      : t.btnStart;

    return (
      <div className="cycle-dock" data-sheet-state={sheetState}>
        <BottomSheetHandle />
        <div className="cycle-top">
          <div className="cycle-transport">
            <button
              type="button"
              className="icon-btn"
              aria-label={t.prevStageAria}
              onClick={() => stepCycleStage(-1)}
            >
              ‹
            </button>
            <button type="button" className="btn btn-primary" onClick={toggleCyclePlaying}>
              {playLabel}
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={t.nextStageAria}
              onClick={() => stepCycleStage(1)}
            >
              ›
            </button>
            <button type="button" className="btn" onClick={restartCycle}>
              {t.btnRestart}
            </button>
          </div>

          <div className="cycle-slider-group">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(cycleProgress)}
              className="cycle-slider"
              aria-label={t.sliderAria}
              aria-valuetext={`${currentStage.shortLabel[language]} — ${Math.round(
                cycleProgress
              )}%`}
              onChange={(e) => setCycleProgress(Number(e.target.value))}
            />
            <strong className="cycle-pct">{Math.round(cycleProgress)}%</strong>
          </div>

          <div className="cycle-regulators">
            <div className="speed-group" role="group" aria-label={t.cycleSpeedLabel}>
              <span className="reg-label">{t.cycleSpeedLabel}:</span>
              {CYCLE_SPEEDS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  className="speed-pill"
                  aria-pressed={cycleSpeed === sp}
                  onClick={() => setCycleSpeed(sp)}
                >
                  {sp}×
                </button>
              ))}
            </div>

            <button
              type="button"
              className="speed-pill"
              aria-pressed={cycleAutoCam}
              onClick={toggleCycleAutoCam}
            >
              {t.cycleAutoCam}
            </button>
            <button
              type="button"
              className="speed-pill"
              aria-pressed={showPlantFlow}
              onClick={togglePlantFlow}
            >
              <span className="swatch-dot" style={{ background: "#ca8a04" }} aria-hidden="true" />
              <span>{t.cutGrain}</span>
            </button>
            <button
              type="button"
              className="speed-pill"
              aria-pressed={showPlantAirflow}
              onClick={togglePlantAirflow}
            >
              <span className="swatch-dot" style={{ background: "#dc2626" }} aria-hidden="true" />
              <span className="swatch-dot" style={{ background: "#0284c7" }} aria-hidden="true" />
              <span>{t.cutAir}</span>
            </button>
            <button
              type="button"
              className="speed-pill"
              aria-pressed={siloCutaway}
              onClick={toggleSiloCutaway}
            >
              {t.btnPlantCutaway}
            </button>
          </div>
        </div>

        <div className="cycle-status-line" aria-live="polite">
          <span>
            {cyclePlaying
              ? `${currentStage.beaconLabel[language]} · ${t.hintPlaying}`
              : `${currentStage.beaconLabel[language]} · ${t.hintPaused}`}
          </span>
        </div>

        <div className="cycle-steps">
          {PROCESS_STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              className="step-chip"
              aria-current={currentStage.index === st.index ? "step" : undefined}
              onClick={() => jumpToStage(st.index)}
            >
              {st.shortLabel[language]}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 3. TAB: INSIDE DRYER CUTAWAY
  if (activeTab === "inside") {
    const activeZone = selectedCutawayZone ?? cutawayZoneRequest.zone;

    return (
      <div className="bottom-dock-wrap" data-sheet-state={sheetState}>
        <BottomSheetHandle />
        <div className="quick-strip" role="group" aria-label={t.cutZonesGroupAria}>
          {CUTAWAY_ZONE_ORDER.map((z) => (
            <button
              key={z}
              type="button"
              className="quick-chip"
              aria-pressed={
                z === "overview"
                  ? selectedCutawayZone === "overview"
                  : activeZone === z
              }
              onClick={() => focusCutawayZone(z, true)}
            >
              {t.cutZones[z]}
            </button>
          ))}
        </div>

        <div className="bottom-dock">
          <button
            type="button"
            className="btn btn-primary"
            onClick={toggleCutawayRunning}
          >
            {cutawayRunning ? t.btnPause : t.btnResume}
          </button>

          <label className="cut-slider-wrap">
            <span>{t.cutawayLabel}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(cutawayAmount * 100)}
              aria-label={t.cutawaySliderAria}
              aria-valuetext={`${Math.round(cutawayAmount * 100)}%`}
              onChange={(e) => setCutawayAmount(Number(e.target.value) / 100)}
            />
            <strong>{Math.round(cutawayAmount * 100)}%</strong>
          </label>

          <span className="dock-sep" aria-hidden="true" />

          <button
            type="button"
            className="dock-btn"
            aria-pressed={cutawayGrain}
            onClick={toggleCutawayGrain}
          >
            <span className="swatch-dot" style={{ background: "#ca8a04" }} aria-hidden="true" />
            <span>{t.cutGrain}</span>
          </button>
          <button
            type="button"
            className="dock-btn"
            aria-pressed={cutawayAirflow}
            onClick={toggleCutawayAirflow}
          >
            <span className="swatch-dot" style={{ background: "#dc2626" }} aria-hidden="true" />
            <span className="swatch-dot" style={{ background: "#0284c7" }} aria-hidden="true" />
            <span>{t.cutAir}</span>
          </button>
          <button
            type="button"
            className="dock-btn"
            aria-pressed={cutawayPins}
            onClick={toggleCutawayPins}
          >
            {t.cutPins}
          </button>
          <button
            type="button"
            className="dock-btn"
            aria-pressed={cutawayAutoOrbit}
            onClick={toggleCutawayAutoOrbit}
          >
            {t.cutOrbit}
          </button>
          <button
            type="button"
            className="dock-btn"
            aria-label={t.btnSnapshot}
            onClick={captureSnapshot}
          >
            <IconCameraSave />
            <span>PNG</span>
          </button>
        </div>
      </div>
    );
  }

  // 4. TAB: ANGLES & 4K STUDIO PHOTO PANELS
  const activePlateId: StudioPlateId =
    studioPlate !== null
      ? studioPlate
      : PLATE_ORDER.includes(plantViewRequest.view as StudioPlateId)
      ? (plantViewRequest.view as StudioPlateId)
      : "aerial";

  const handleAnglesKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = PLATE_ORDER.indexOf(activePlateId);
    if (idx < 0) return;
    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (idx + 1) % PLATE_ORDER.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (idx - 1 + PLATE_ORDER.length) % PLATE_ORDER.length;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const targetId = PLATE_ORDER[nextIdx];
      if (studioPlate !== null) setStudioPlate(targetId);
      else focusPlantView(targetId);
      angleBtnRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div className="bottom-dock-wrap" data-sheet-state={sheetState} style={{ width: "min(960px, calc(100% - 24px))" }}>
      <BottomSheetHandle />
      <div className="quick-strip">
        <button
          type="button"
          className="quick-chip"
          aria-pressed={studioPlate === null}
          onClick={() => setStudioPlate(null)}
        >
          {t.anglesModeLive}
        </button>
        <button
          type="button"
          className="quick-chip"
          aria-pressed={studioPlate !== null}
          onClick={() => setStudioPlate(studioPlate ?? activePlateId)}
        >
          <IconStudioGallery />
          <span style={{ marginLeft: 5 }}>{t.anglesModeStudio}</span>
        </button>
        {studioPlate === null && (
          <button
            type="button"
            className="quick-chip"
            aria-pressed={!plantPlaying}
            onClick={togglePlantPlaying}
          >
            {plantPlaying ? t.btnMotionOn : t.btnMotionPaused}
          </button>
        )}
      </div>

      <div
        className="angles-dock-inline"
        role="radiogroup"
        aria-label={t.anglesGroupAria}
        onKeyDown={handleAnglesKeyDown}
      >
        {PLATE_ORDER.map((id, idx) => {
          const active = activePlateId === id;
          return (
            <button
              key={id}
              ref={(el) => {
                angleBtnRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              className="angle-btn"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              onClick={() => {
                if (studioPlate !== null) setStudioPlate(id);
                else focusPlantView(id);
              }}
            >
              <strong>{t.angles[id].title}</strong>
              <span>{t.angles[id].desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
