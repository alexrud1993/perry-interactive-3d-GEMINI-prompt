import { useEffect, useRef, useState } from "react";
import { ANNOTATIONS, type ZoneId } from "../cutaway/constants";
import { DryerEngine, type ProjectedPin } from "../cutaway/DryerEngine";
import { TRANSLATIONS } from "../i18n/translations";
import { useAppState } from "../state/AppStateContext";

export function CutawayViewport() {
  const {
    language,
    qualityPref,
    cutawayAmount,
    syncCutawayFromEngine,
    cutawayRunning,
    cutawayAirflow,
    cutawayGrain,
    cutawayPins,
    cutawayAutoOrbit,
    cutawayDof,
    cutawayZoneRequest,
    selectedCutawayZone,
    focusCutawayZone,
    returnToPlantDryer,
    registerSnapshotHandler,
    announce,
  } = useAppState();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DryerEngine | null>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const fromEngineValRef = useRef<number | null>(null);
  const [webglError, setWebglError] = useState(false);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    setWebglError(false);

    let engine: DryerEngine | null = null;
    try {
      engine = new DryerEngine(
        container,
        {
          onCutawayProgress: (val) => {
            fromEngineValRef.current = val;
            syncCutawayFromEngine(val);
          },
          onContextLost: () => {
            setWebglError(true);
          },
          onPinsUpdate: (pins: ProjectedPin[]) => {
            for (let i = 0; i < pins.length; i++) {
              const el = pinRefs.current[i];
              if (!el) continue;
              const p = pins[i];
              if (p.visible) {
                el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
                el.style.visibility = "visible";
              } else {
                el.style.visibility = "hidden";
              }
            }
          },
        },
        qualityPref
      );
      engineRef.current = engine;
      registerSnapshotHandler(() =>
        engine?.capturePng(() => announce(TRANSLATIONS[language].snapshotSaved))
      );
    } catch {
      setWebglError(true);
    }

    return () => {
      registerSnapshotHandler(null);
      engine?.dispose();
      engineRef.current = null;
    };
  }, [syncCutawayFromEngine, qualityPref, registerSnapshotHandler, announce, language]);

  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setRunning(cutawayRunning);
  }, [cutawayRunning]);

  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setAirflow(cutawayAirflow);
  }, [cutawayAirflow]);

  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setGrain(cutawayGrain);
  }, [cutawayGrain]);

  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setShowPins(cutawayPins);
  }, [cutawayPins]);

  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setAutoOrbit(cutawayAutoOrbit);
  }, [cutawayAutoOrbit]);

  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setDof(cutawayDof);
  }, [cutawayDof]);

  useEffect(() => {
    if (!engineRef.current || cutawayZoneRequest.nonce === 0) return;
    engineRef.current.focusPreset(cutawayZoneRequest.zone);
  }, [cutawayZoneRequest]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (
      fromEngineValRef.current !== null &&
      Math.abs(fromEngineValRef.current - cutawayAmount) < 0.0001
    ) {
      fromEngineValRef.current = null;
      return;
    }
    fromEngineValRef.current = null;
    engine.setCutaway(cutawayAmount);
  }, [cutawayAmount]);

  if (webglError) {
    return (
      <div className="viewport-fallback">
        <h3>{t.webglFallbackTitle}</h3>
        <p>{t.webglFallbackBody}</p>
      </div>
    );
  }

  return (
    <div className="viewport-container">
      <div ref={mountRef} className="viewport-container" />

      <div className="cutaway-context-bar">
        <button
          type="button"
          className="btn btn-back-complex"
          onClick={returnToPlantDryer}
        >
          {t.btnBackToComplex}
        </button>
        <span className="cutaway-context-text">{t.cutawayContextNote}</span>
      </div>

      {cutawayPins && (
        <div className="cutaway-pins-layer" aria-hidden={!cutawayPins}>
          {ANNOTATIONS.map((ann, idx) => (
            <button
              key={ann.id}
              ref={(el) => {
                pinRefs.current[idx] = el;
              }}
              type="button"
              className={`cutaway-pin accent-${ann.accent} ${
                selectedCutawayZone === ann.id ? "is-selected" : ""
              }`}
              aria-label={t.cutPinLabels[ann.id]}
              aria-pressed={selectedCutawayZone === ann.id}
              style={{ visibility: "hidden" }}
              onClick={() => focusCutawayZone(ann.id as ZoneId, true)}
            >
              <span className="cutaway-pin-idx">{ann.index}</span>
              <span>{t.cutPinLabels[ann.id]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
