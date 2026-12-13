import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { BottomDock } from "../components/panels/BottomDock";
import { DisclaimerPill } from "../components/panels/DisclaimerPill";
import { HeaderBar } from "../components/panels/HeaderBar";
import { InspectorDrawer } from "../components/panels/InspectorDrawer";
import { TRANSLATIONS } from "../i18n/translations";
import { AppStateProvider, useAppState } from "../state/AppStateContext";

const HybridPlantScene = lazy(() =>
  import("../scene/HybridPlantScene").then((m) => ({ default: m.HybridPlantScene }))
);
const CutawayViewport = lazy(() =>
  import("../scene/CutawayViewport").then((m) => ({ default: m.CutawayViewport }))
);

function WorkspaceShell() {
  const {
    language,
    activeTab,
    selectedId,
    selectedCutawayZone,
    statusAnnouncement,
    cleanView,
    setCleanView,
    labelsVisible,
    sheetState,
    setStudioPlate,
  } = useAppState();
  const returnButtonRef = useRef<HTMLButtonElement | null>(null);
  const [restoreDimmed, setRestoreDimmed] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const t = TRANSLATIONS[language];
  const isInside = activeTab === "inside";
  const hasInspector = isInside ? Boolean(selectedCutawayZone) : Boolean(selectedId);
  const wasCleanRef = useRef(false);

  useEffect(() => {
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    if (!cleanView) {
      setRestoreDimmed(false);
      if (wasCleanRef.current) {
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus()
        );
      }
      wasCleanRef.current = false;
      return;
    }

    wasCleanRef.current = true;
    setRestoreDimmed(false);
    document.querySelectorAll<HTMLElement>("[popover]").forEach((popover) => {
      try {
        if (popover.matches(":popover-open")) popover.hidePopover();
      } catch {
        // Ignore browsers without native popover support.
      }
    });
    requestAnimationFrame(() => returnButtonRef.current?.focus({ preventScroll: true }));

    const armIdleTimer = () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      setRestoreDimmed(false);
      idleTimerRef.current = window.setTimeout(() => setRestoreDimmed(true), 2500);
    };
    const onPointerMove = () => armIdleTimer();
    const onPointerDown = (event: PointerEvent) => {
      const edge = 52;
      if (
        event.clientX <= edge ||
        event.clientY <= edge ||
        event.clientX >= window.innerWidth - edge ||
        event.clientY >= window.innerHeight - edge
      ) armIdleTimer();
    };

    armIdleTimer();
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [cleanView]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) return;
      if ((event.key === "h" || event.key === "H") && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (!cleanView) setStudioPlate(null);
        setCleanView(!cleanView);
      } else if (cleanView && event.key === "Escape") {
        event.preventDefault();
        setCleanView(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cleanView, setCleanView, setStudioPlate]);

  return (
    <div
      className={`app-shell${hasInspector ? " has-inspector" : ""}${cleanView ? " clean-view" : ""}${labelsVisible ? "" : " labels-hidden"}`}
      data-sheet-state={sheetState}
    >
      <h1 className="sr-only">{t.pageHeading}</h1>
      <HeaderBar />
      <main
        className="viewport-stage"
        id="workspace-tabpanel"
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        <DisclaimerPill />
        <div className="sr-only" aria-live="polite">
          {statusAnnouncement}
        </div>

        <Suspense
          fallback={
            <div className="viewport-fallback" aria-busy="true">
              <p>{t.loadingScene}</p>
            </div>
          }
        >
          {isInside ? <CutawayViewport /> : <HybridPlantScene />}
        </Suspense>

        <InspectorDrawer />
        <BottomDock />
        {!hasInspector && activeTab !== "angles" && (
          <div className="controls-hint">{t.controlsHint}</div>
        )}
        <button
          ref={returnButtonRef}
          type="button"
          className={`clean-view-return${restoreDimmed ? " is-dimmed" : ""}`}
          aria-label={t.exitCleanView}
          title={`${t.exitCleanView} (H / Esc)`}
          onClick={() => setCleanView(false)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5H5v4M5.5 5.5l6 6M15 6h4v4M19 6l-6 6M9 19H5v-4m.5 3.5 6-6M15 18h4v-4m0 4-6-6" />
          </svg>
          <span>{t.exitCleanView}</span>
        </button>
      </main>
    </div>
  );
}

export function App() {
  return (
    <AppStateProvider>
      <WorkspaceShell />
    </AppStateProvider>
  );
}

export default App;
