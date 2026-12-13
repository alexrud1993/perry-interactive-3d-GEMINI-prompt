import type { LocalizedText } from "./equipment";

export interface ProcessStage {
  index: number;
  id: string;
  shortLabel: LocalizedText;
  beaconLabel: LocalizedText;
  equipmentId: string;
  startPct: number;
  endPct: number;
  markerPos: [number, number, number];
}

export const PROCESS_STAGES: ProcessStage[] = [
  {
    index: 0,
    id: "stage-intake",
    shortLabel: { uk: "1. Приймання", en: "1. Intake" },
    beaconLabel: { uk: "1. Фура висипає зерно в яму", en: "1. Truck tips grain into pit" },
    equipmentId: "IN-01",
    startPct: 0,
    endPct: 17,
    markerPos: [-10.8, 5.4, 0],
  },
  {
    index: 1,
    id: "stage-clean",
    shortLabel: { uk: "2. Очищення", en: "2. Cleaning" },
    beaconLabel: { uk: "2. Очищення через AC-60", en: "2. Pre-cleaning in AC-60" },
    equipmentId: "ASP-01",
    startPct: 17,
    endPct: 33,
    markerPos: [-4.1, 6.2, 0.2],
  },
  {
    index: 2,
    id: "stage-buffer",
    shortLabel: { uk: "3. Буфер", en: "3. Buffer" },
    beaconLabel: { uk: "3. Подача у верхній буфер", en: "3. Loading top buffer" },
    equipmentId: "DRY-01-BUF",
    startPct: 33,
    endPct: 50,
    markerPos: [0, 14.8, 0],
  },
  {
    index: 3,
    id: "stage-dry",
    shortLabel: { uk: "4. Сушіння", en: "4. Drying" },
    beaconLabel: { uk: "4. Сушіння в шахті", en: "4. Drying zone in shaft" },
    equipmentId: "DRY-01-DRY",
    startPct: 50,
    endPct: 67,
    markerPos: [0, 9.5, 0],
  },
  {
    index: 4,
    id: "stage-cool",
    shortLabel: { uk: "5. Охолодження", en: "5. Cooling" },
    beaconLabel: { uk: "5. Охолодження перед виходом", en: "5. Cooling & discharge" },
    equipmentId: "DRY-01-COOL",
    startPct: 67,
    endPct: 83,
    markerPos: [0, 4.8, 0],
  },
  {
    index: 5,
    id: "stage-storage",
    shortLabel: { uk: "6. Силоси і фура", en: "6. Silos & Truck" },
    beaconLabel: { uk: "6. Силоси та відвантаження у фуру", en: "6. Silos & truck load-out" },
    equipmentId: "OUT-01",
    startPct: 83,
    endPct: 100,
    markerPos: [14.5, 9.2, 0],
  },
];

export function getStageForProgress(pct: number): ProcessStage {
  const clamped = Math.max(0, Math.min(99.99, pct));
  return (
    PROCESS_STAGES.find((s) => clamped >= s.startPct && clamped < s.endPct) ??
    PROCESS_STAGES[PROCESS_STAGES.length - 1]
  );
}
