import { useEffect, useRef } from "react";
import { CUTAWAY_ZONES_INFO } from "../../data/cutawayZones";
import { EQUIPMENT_BY_ID } from "../../data/equipment";
import { TRANSLATIONS } from "../../i18n/translations";
import { useAppState } from "../../state/AppStateContext";
import { BottomSheetHandle } from "./BottomSheetHandle";

export function InspectorDrawer() {
  const {
    language,
    activeTab,
    sheetState,
    selectedId,
    selectEquipment,
    stepEquipment,
    resetPlantCamera,
    openDryerCutawayFromPlant,
    selectedCutawayZone,
    focusCutawayZone,
    closeCutawayZoneCard,
    stepCutawayZone,
    returnToPlantDryer,
  } = useAppState();

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const detailsRef = useRef<HTMLDetailsElement | null>(null);
  const prevKeyRef = useRef<string | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const isInside = activeTab === "inside";
  const activeKey = isInside
    ? selectedCutawayZone
      ? `zone:${selectedCutawayZone}`
      : null
    : selectedId
    ? `eq:${selectedId}`
    : null;

  useEffect(() => {
    if (activeKey && !prevKeyRef.current) {
      if (document.activeElement instanceof HTMLElement) {
        triggerRef.current = document.activeElement;
      }
    }
    if (activeKey && activeKey !== prevKeyRef.current) {
      if (detailsRef.current) detailsRef.current.open = false;
    }
    if (!activeKey && prevKeyRef.current) {
      triggerRef.current?.focus();
      triggerRef.current = null;
    }
    prevKeyRef.current = activeKey;
  }, [activeKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      try {
        if (document.querySelector("[popover]:popover-open")) return;
      } catch {
        // Older browsers without :popover-open pseudo-class
      }
      if (isInside && selectedCutawayZone) {
        closeCutawayZoneCard();
      } else if (!isInside && selectedId) {
        selectEquipment(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isInside, selectedCutawayZone, selectedId, closeCutawayZoneCard, selectEquipment]);

  const t = TRANSLATIONS[language];

  // 1. INSIDE DRYER CUTAWAY ZONE INFO CARD
  if (isInside) {
    if (!selectedCutawayZone) return null;
    const zone = CUTAWAY_ZONES_INFO[selectedCutawayZone];
    if (!zone) return null;

    return (
      <aside className="inspector" id="inspector" aria-labelledby="insTitle" tabIndex={-1} data-sheet-state={sheetState}>
        <BottomSheetHandle />
        <div className="inspector-head">
          <span className="inspector-code">{zone.code[language]}</span>
          <div className="inspector-nav">
            <button
              type="button"
              className="icon-btn"
              aria-label={t.prevUnitAria}
              onClick={() => stepCutawayZone(-1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={t.nextUnitAria}
              onClick={() => stepCutawayZone(1)}
            >
              ›
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              className="icon-btn"
              aria-label={t.closeAria}
              onClick={closeCutawayZoneCard}
            >
              &times;
            </button>
          </div>
        </div>

        <h2 className="inspector-title" id="insTitle">
          {zone.title[language]}
        </h2>
        <div className="inspector-subtitle">{zone.subtitle[language]}</div>
        <p className="inspector-body">{zone.description[language]}</p>

        <div className="inspector-fn-label">{t.fnPrincipleHeading}</div>
        <p className="inspector-body">{zone.function[language]}</p>

        <div className="inspector-fn-label">{t.specsHeading}</div>
        <dl className="inspector-specs">
          {zone.specs.map((sp, idx) => (
            <div key={idx} className="spec-cell">
              <dt>{sp.label[language]}</dt>
              <dd>{sp.value[language]}</dd>
            </div>
          ))}
        </dl>

        <div className="inspector-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={returnToPlantDryer}
          >
            {t.btnBackToComplex}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => focusCutawayZone(selectedCutawayZone, true)}
          >
            {t.btnFocusZone}
          </button>
        </div>

        <details className="source-details" ref={detailsRef}>
          <summary>{t.btnSources}</summary>
          <p>
            <strong>{t.evidenceLabels[zone.evidenceStatus]}</strong>
            {` — ${zone.sourceNote[language]}`}
          </p>
          <p className="legend-note">{t.legendNote}</p>
        </details>
      </aside>
    );
  }

  // 2. OUTDOOR COMPLEX EQUIPMENT INFO CARD
  if (!selectedId) return null;
  const item = EQUIPMENT_BY_ID[selectedId];
  if (!item) return null;

  const isDryerRelated =
    selectedId === "DRY-01" ||
    selectedId === "DRY-02" ||
    selectedId === "AIR-02" ||
    selectedId === "CTRL-01";

  return (
    <aside className="inspector" id="inspector" aria-labelledby="insTitle" tabIndex={-1} data-sheet-state={sheetState}>
      <BottomSheetHandle />
      <div className="inspector-head">
        <span className="inspector-code">{item.id}</span>
        <div className="inspector-nav">
          <button
            type="button"
            className="icon-btn"
            aria-label={t.prevUnitAria}
            onClick={() => stepEquipment(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={t.nextUnitAria}
            onClick={() => stepEquipment(1)}
          >
            ›
          </button>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            aria-label={t.closeAria}
            onClick={() => selectEquipment(null)}
          >
            &times;
          </button>
        </div>
      </div>

      <h2 className="inspector-title" id="insTitle">
        {item.name[language]}
      </h2>
      <p className="inspector-body">{item.description[language]}</p>

      <div className="inspector-fn-label">{t.fnHeading}</div>
      <p className="inspector-body">{item.function[language]}</p>

      {item.specs && item.specs.length > 0 && (
        <>
          <div className="inspector-fn-label">{t.specsHeading}</div>
          <dl className="inspector-specs">
            {item.specs.map((sp, idx) => (
              <div key={idx} className="spec-cell">
                <dt>{sp.label[language]}</dt>
                <dd>{sp.value[language]}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <div className="inspector-actions">
        {isDryerRelated && (
          <button
            type="button"
            className="btn btn-accent-cta"
            onClick={() =>
              openDryerCutawayFromPlant(selectedId === "AIR-02" ? "fans" : "overview")
            }
          >
            {t.btnOpenCutawayCta}
          </button>
        )}
        <button
          type="button"
          className="btn"
          onClick={() => selectEquipment(selectedId, true)}
        >
          {t.btnFocusUnit}
        </button>
        <button type="button" className="btn" onClick={resetPlantCamera}>
          {t.btnShowAll}
        </button>
      </div>

      <details className="source-details" ref={detailsRef}>
        <summary>{t.btnSources}</summary>
        <p>
          <strong>{t.evidenceLabels[item.evidenceStatus]}</strong>
          {item.sourceNotes[0] ? ` — ${item.sourceNotes[0][language]}` : ""}
        </p>
        <p className="legend-note">{t.legendNote}</p>
      </details>
    </aside>
  );
}
