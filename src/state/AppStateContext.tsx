import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ZoneId } from "../cutaway/constants";
import { PRIMARY_INSPECTABLE_IDS } from "../data/equipment";
import { PROCESS_STAGES, getStageForProgress } from "../data/process";
import {
  TRANSLATIONS,
  type AppTab,
  type Language,
  type PlantViewId,
  type StudioPlateId,
} from "../i18n/translations";
import type { QualityPreference } from "../utils/qualityTier";

export type CycleSpeed = 0.5 | 1 | 1.5 | 2;

export interface PlantCameraRequest {
  view: PlantViewId;
  nonce: number;
}

export interface CutawayZoneRequest {
  zone: ZoneId;
  nonce: number;
}

const CUTAWAY_ZONE_SEQUENCE: ZoneId[] = [
  "overview",
  "buffer",
  "drying",
  "cooling",
  "discharge",
  "heat",
  "fans",
];

const EQUIPMENT_TO_PLANT_VIEW: Record<string, PlantViewId> = {
  "IN-01": "intake",
  "ASP-01": "elevator",
  "DRY-01": "dryer",
  "DRY-02": "dryer",
  "AIR-02": "rear",
  "TRN-01": "elevator",
  "STO-01": "storage",
  "OUT-01": "dispatch",
  "CTRL-01": "rear",
};

const STAGE_TO_PLANT_VIEW: PlantViewId[] = [
  "intake",
  "elevator",
  "dryer",
  "dryer",
  "storage",
  "dispatch",
];

export type SheetState = "collapsed" | "half" | "expanded";

interface AppStateValue {
  language: Language;
  cleanView: boolean;
  setCleanView: (enabled: boolean) => void;
  labelsVisible: boolean;
  setLabelsVisible: (visible: boolean) => void;
  sheetState: SheetState;
  setSheetState: (state: SheetState) => void;
  setLanguage: (lang: Language) => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  selectedId: string | null;
  selectEquipment: (id: string | null, focusCamera?: boolean) => void;
  stepEquipment: (dir: -1 | 1) => void;

  // Performance quality preference (Auto detects iPad/Mobile vs Desktop)
  qualityPref: QualityPreference;
  setQualityPref: (pref: QualityPreference) => void;

  // Plant (perry.glb + 4K Cycles plates + outdoor X-ray & flows)
  plantViewRequest: PlantCameraRequest;
  focusPlantView: (view: PlantViewId) => void;
  resetPlantCamera: () => void;
  siloCutaway: boolean;
  toggleSiloCutaway: () => void;
  showPlantFlow: boolean;
  togglePlantFlow: () => void;
  showPlantAirflow: boolean;
  togglePlantAirflow: () => void;
  plantPlaying: boolean;
  togglePlantPlaying: () => void;
  openDryerCutawayFromPlant: (zone?: ZoneId) => void;
  returnToPlantDryer: () => void;
  studioPlate: StudioPlateId | null;
  setStudioPlate: (plate: StudioPlateId | null) => void;
  captureSnapshot: () => void;
  registerSnapshotHandler: (fn: (() => void) | null) => void;

  // Work cycle playback & regulation
  cyclePlaying: boolean;
  startedOnce: boolean;
  cycleProgress: number;
  cycleSpeed: CycleSpeed;
  setCycleSpeed: (speed: CycleSpeed) => void;
  cycleAutoCam: boolean;
  toggleCycleAutoCam: () => void;
  disableCycleAutoCam: () => void;
  toggleCyclePlaying: () => void;
  restartCycle: () => void;
  setCycleProgress: (pct: number) => void;
  jumpToStage: (stageIdx: number) => void;
  stepCycleStage: (dir: -1 | 1) => void;

  // Inside dryer cutaway (1-to-1 g4ch DryerEngine + Zone Info Inspector)
  cutawayAmount: number;
  setCutawayAmount: (val: number) => void;
  syncCutawayFromEngine: (val: number) => void;
  cutawayRunning: boolean;
  toggleCutawayRunning: () => void;
  cutawayAirflow: boolean;
  toggleCutawayAirflow: () => void;
  cutawayGrain: boolean;
  toggleCutawayGrain: () => void;
  cutawayPins: boolean;
  toggleCutawayPins: () => void;
  cutawayAutoOrbit: boolean;
  toggleCutawayAutoOrbit: () => void;
  cutawayDof: boolean;
  toggleCutawayDof: () => void;
  cutawayZoneRequest: CutawayZoneRequest;
  selectedCutawayZone: ZoneId | null;
  focusCutawayZone: (zone: ZoneId, openCard?: boolean) => void;
  closeCutawayZoneCard: () => void;
  stepCutawayZone: (dir: -1 | 1) => void;

  statusAnnouncement: string;
  announce: (msg: string) => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("uk");
  const [cleanView, setCleanView] = useState(false);
  const [labelsVisible, setLabelsVisible] = useState(true);
  const [sheetState, setSheetState] = useState<SheetState>("collapsed");
  const [activeTab, setActiveTabState] = useState<AppTab>("complex");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [qualityPref, setQualityPrefState] = useState<QualityPreference>("auto");

  const [plantViewRequest, setPlantViewRequest] = useState<PlantCameraRequest>({
    view: "aerial",
    nonce: 0,
  });
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [siloCutaway, setSiloCutaway] = useState(true);
  const [showPlantFlow, setShowPlantFlow] = useState(true);
  const [showPlantAirflow, setShowPlantAirflow] = useState(true);
  const [plantPlaying, setPlantPlaying] = useState(!prefersReduced);
  const [studioPlate, setStudioPlate] = useState<StudioPlateId | null>(null);

  const [cyclePlaying, setCyclePlaying] = useState(false);
  const [startedOnce, setStartedOnce] = useState(false);
  const [cycleProgress, setCycleProgressState] = useState(0);
  const [cycleSpeed, setCycleSpeedState] = useState<CycleSpeed>(1);
  const [cycleAutoCam, setCycleAutoCam] = useState(true);

  const [cutawayAmount, setCutawayAmountState] = useState(0.78);
  const [cutawayRunning, setCutawayRunning] = useState(!prefersReduced);
  const [cutawayAirflow, setCutawayAirflow] = useState(true);
  const [cutawayGrain, setCutawayGrain] = useState(true);
  const [cutawayPins, setCutawayPins] = useState(true);
  const [cutawayAutoOrbit, setCutawayAutoOrbit] = useState(false);
  const [cutawayDof, setCutawayDof] = useState(false);
  const [cutawayZoneRequest, setCutawayZoneRequest] = useState<CutawayZoneRequest>({
    zone: "overview",
    nonce: 0,
  });
  const [selectedCutawayZone, setSelectedCutawayZone] = useState<ZoneId | null>(null);

  const [statusAnnouncement, setStatusAnnouncement] = useState("");
  const snapshotHandlerRef = useRef<(() => void) | null>(null);
  const cycleRef = useRef(0);
  cycleRef.current = cycleProgress;
  const lastAutoStageRef = useRef<number>(-1);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = TRANSLATIONS[language].pageTitle;
  }, [language]);

  const focusPlantView = useCallback((view: PlantViewId) => {
    setStudioPlate(null);
    setPlantViewRequest((prev) => ({ view, nonce: prev.nonce + 1 }));
  }, []);

  useEffect(() => {
    if (!cyclePlaying || activeTab !== "cycle") return;
    let rafId = 0;
    let lastTime = performance.now();
    const baseSpeedPctPerSec = 4.4;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      const next = (cycleRef.current + dt * baseSpeedPctPerSec * cycleSpeed) % 100;
      setCycleProgressState(next);

      if (cycleAutoCam && activeTab === "cycle") {
        const st = getStageForProgress(next);
        if (st.index !== lastAutoStageRef.current) {
          lastAutoStageRef.current = st.index;
          const view = STAGE_TO_PLANT_VIEW[st.index] ?? "aerial";
          focusPlantView(view);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [cyclePlaying, cycleSpeed, cycleAutoCam, activeTab, focusPlantView]);

  const setLanguage = useCallback((lang: Language) => setLanguageState(lang), []);
  const setQualityPref = useCallback((pref: QualityPreference) => setQualityPrefState(pref), []);
  const announce = useCallback((msg: string) => setStatusAnnouncement(msg), []);

  const resetPlantCamera = useCallback(() => {
    setStudioPlate(null);
    setPlantViewRequest((prev) => ({ view: "aerial", nonce: prev.nonce + 1 }));
  }, []);

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      setActiveTabState(tab);
      if (tab !== "angles") {
        setStudioPlate(null);
      }
      if (tab !== "cycle") {
        setCyclePlaying(false);
      }
      if (tab === "inside") {
        setSelectedId(null);
      } else {
        setSelectedCutawayZone(null);
        if (tab === "angles" || tab === "cycle") {
          setSelectedId(null);
        }
      }
      if (tab === "cycle") {
        setShowPlantFlow(true);
        setShowPlantAirflow(true);
        focusPlantView("aerial");
      } else if (tab === "complex") {
        focusPlantView("aerial");
      } else if (tab === "angles") {
        setPlantViewRequest((prev) => {
          const validPlates: PlantViewId[] = ["aerial", "plan", "intake", "rear"];
          return validPlates.includes(prev.view)
            ? prev
            : { view: "aerial", nonce: prev.nonce + 1 };
        });
      }
    },
    [focusPlantView]
  );

  const openDryerCutawayFromPlant = useCallback((zone: ZoneId = "overview") => {
    setSelectedId(null);
    setStudioPlate(null);
    setCyclePlaying(false);
    setActiveTabState("inside");
    setCutawayZoneRequest((prev) => ({ zone, nonce: prev.nonce + 1 }));
    // Open the overview without selecting a zone card.
    setSelectedCutawayZone(zone === "overview" ? null : zone);
  }, []);

  const returnToPlantDryer = useCallback(() => {
    setSelectedCutawayZone(null);
    setActiveTabState("complex");
    setPlantViewRequest((prev) => ({ view: "dryer", nonce: prev.nonce + 1 }));
    setSelectedId("DRY-01");
  }, []);

  const selectEquipment = useCallback(
    (id: string | null, focusCamera = false) => {
      if (id) setSheetState("half");
      setSelectedId((prev) => {
        const next = prev === id && !focusCamera ? null : id;
        if (next && focusCamera) {
          const targetView = EQUIPMENT_TO_PLANT_VIEW[next] ?? "aerial";
          focusPlantView(targetView);
        }
        return next;
      });
    },
    [focusPlantView, setSheetState]
  );

  const stepEquipment = useCallback(
    (dir: -1 | 1) => {
      setSelectedId((prev) => {
        const idx = prev
          ? PRIMARY_INSPECTABLE_IDS.indexOf(prev as (typeof PRIMARY_INSPECTABLE_IDS)[number])
          : -1;
        const nextIdx =
          idx === -1
            ? 0
            : (idx + dir + PRIMARY_INSPECTABLE_IDS.length) % PRIMARY_INSPECTABLE_IDS.length;
        const nextId = PRIMARY_INSPECTABLE_IDS[nextIdx];
        focusPlantView(EQUIPMENT_TO_PLANT_VIEW[nextId] ?? "aerial");
        return nextId;
      });
    },
    [focusPlantView]
  );

  const toggleSiloCutaway = useCallback(() => setSiloCutaway((p) => !p), []);
  const togglePlantFlow = useCallback(() => setShowPlantFlow((p) => !p), []);
  const togglePlantAirflow = useCallback(() => setShowPlantAirflow((p) => !p), []);
  const togglePlantPlaying = useCallback(() => setPlantPlaying((p) => !p), []);

  const registerSnapshotHandler = useCallback((fn: (() => void) | null) => {
    snapshotHandlerRef.current = fn;
  }, []);

  const captureSnapshot = useCallback(() => {
    snapshotHandlerRef.current?.();
  }, []);

  const setCycleSpeed = useCallback((speed: CycleSpeed) => setCycleSpeedState(speed), []);
  const toggleCycleAutoCam = useCallback(() => setCycleAutoCam((p) => !p), []);
  const disableCycleAutoCam = useCallback(() => setCycleAutoCam(false), []);

  const toggleCyclePlaying = useCallback(() => {
    setCyclePlaying((prev) => {
      const next = !prev;
      if (next) setStartedOnce(true);
      return next;
    });
  }, []);

  const restartCycle = useCallback(() => {
    setCycleProgressState(0);
    setStartedOnce(false);
    lastAutoStageRef.current = 0;
    focusPlantView("intake");
  }, [focusPlantView]);

  const setCycleProgress = useCallback((pct: number) => {
    setCycleProgressState(Math.max(0, Math.min(100, pct)));
  }, []);

  const jumpToStage = useCallback(
    (stageIdx: number) => {
      const stage = PROCESS_STAGES[stageIdx];
      if (!stage) return;
      lastAutoStageRef.current = stageIdx;
      setCycleProgressState(stage.startPct + 2);
      const view = STAGE_TO_PLANT_VIEW[stageIdx] ?? "aerial";
      focusPlantView(view);
    },
    [focusPlantView]
  );

  const stepCycleStage = useCallback(
    (dir: -1 | 1) => {
      const cur = getStageForProgress(cycleRef.current);
      const nextIdx = (cur.index + dir + PROCESS_STAGES.length) % PROCESS_STAGES.length;
      jumpToStage(nextIdx);
    },
    [jumpToStage]
  );

  const setCutawayAmount = useCallback((val: number) => setCutawayAmountState(val), []);
  const syncCutawayFromEngine = useCallback((val: number) => setCutawayAmountState(val), []);
  const toggleCutawayRunning = useCallback(() => setCutawayRunning((p) => !p), []);
  const toggleCutawayAirflow = useCallback(() => setCutawayAirflow((p) => !p), []);
  const toggleCutawayGrain = useCallback(() => setCutawayGrain((p) => !p), []);
  const toggleCutawayPins = useCallback(() => setCutawayPins((p) => !p), []);
  const toggleCutawayAutoOrbit = useCallback(() => setCutawayAutoOrbit((p) => !p), []);
  const toggleCutawayDof = useCallback(() => setCutawayDof((p) => !p), []);

  const focusCutawayZone = useCallback((zone: ZoneId, openCard = true) => {
    setCutawayZoneRequest((prev) => ({ zone, nonce: prev.nonce + 1 }));
    if (openCard) {
      setSheetState("half");
      setSelectedCutawayZone(zone);
    }
  }, [setSheetState]);

  const closeCutawayZoneCard = useCallback(() => {
    setSelectedCutawayZone(null);
  }, []);

  const stepCutawayZone = useCallback((dir: -1 | 1) => {
    setSelectedCutawayZone((prev) => {
      const idx = prev ? CUTAWAY_ZONE_SEQUENCE.indexOf(prev) : 0;
      const nextIdx =
        (idx + dir + CUTAWAY_ZONE_SEQUENCE.length) % CUTAWAY_ZONE_SEQUENCE.length;
      const nextZone = CUTAWAY_ZONE_SEQUENCE[nextIdx];
      setCutawayZoneRequest((r) => ({ zone: nextZone, nonce: r.nonce + 1 }));
      return nextZone;
    });
  }, []);

  const value = useMemo<AppStateValue>(
    () => ({
      language,
      cleanView,
      setCleanView,
      labelsVisible,
      setLabelsVisible,
      sheetState,
      setSheetState,
      setLanguage,
      activeTab,
      setActiveTab,
      selectedId,
      selectEquipment,
      stepEquipment,
      qualityPref,
      setQualityPref,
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
      returnToPlantDryer,
      studioPlate,
      setStudioPlate,
      captureSnapshot,
      registerSnapshotHandler,
      cyclePlaying,
      startedOnce,
      cycleProgress,
      cycleSpeed,
      setCycleSpeed,
      cycleAutoCam,
      toggleCycleAutoCam,
      disableCycleAutoCam,
      toggleCyclePlaying,
      restartCycle,
      setCycleProgress,
      jumpToStage,
      stepCycleStage,
      cutawayAmount,
      setCutawayAmount,
      syncCutawayFromEngine,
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
      cutawayDof,
      toggleCutawayDof,
      cutawayZoneRequest,
      selectedCutawayZone,
      focusCutawayZone,
      closeCutawayZoneCard,
      stepCutawayZone,
      statusAnnouncement,
      announce,
    }),
    [
      language,
      setLanguage,
      cleanView,
      setCleanView,
      labelsVisible,
      setLabelsVisible,
      sheetState,
      setSheetState,
      activeTab,
      setActiveTab,
      selectedId,
      selectEquipment,
      stepEquipment,
      qualityPref,
      setQualityPref,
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
      returnToPlantDryer,
      studioPlate,
      captureSnapshot,
      registerSnapshotHandler,
      cyclePlaying,
      startedOnce,
      cycleProgress,
      cycleSpeed,
      setCycleSpeed,
      cycleAutoCam,
      toggleCycleAutoCam,
      disableCycleAutoCam,
      toggleCyclePlaying,
      restartCycle,
      setCycleProgress,
      jumpToStage,
      stepCycleStage,
      cutawayAmount,
      setCutawayAmount,
      syncCutawayFromEngine,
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
      cutawayDof,
      toggleCutawayDof,
      cutawayZoneRequest,
      selectedCutawayZone,
      focusCutawayZone,
      closeCutawayZoneCard,
      stepCutawayZone,
      statusAnnouncement,
      announce,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used inside AppStateProvider");
  }
  return ctx;
}
