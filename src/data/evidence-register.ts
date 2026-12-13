import type { LocalizedText } from "./equipment";

export interface EvidenceSource {
  id: string;
  title: LocalizedText;
  urlOrPath: string;
  accessDate: string;
  scope: LocalizedText;
}

export const EVIDENCE_SOURCES: EvidenceSource[] = [
  {
    id: "SRC-SHOSTAK",
    title: {
      uk: "Кейс Perry: Сергій Шостак (S219, Львівська обл.)",
      en: "Perry Case Study: Serhii Shostak (S219, Lviv region)",
    },
    urlOrPath: "https://perry.in.ua/case-studies-new/shostak-s219",
    accessDate: "2026-12-12",
    scope: {
      uk: "S219 (30 т/год), вбудовані аспіратори AC-60, транспорт 60 т/год, кукурудза/соняшник/соя.",
      en: "S219 (30 t/h), integrated AC-60 aspirators, 60 t/h handling, corn/sunflower/soy.",
    },
  },
  {
    id: "SRC-S-SERIES",
    title: {
      uk: "Perry Україна: Зерносушарки серії S",
      en: "Perry Ukraine: S-Series Grain Dryers",
    },
    urlOrPath: "https://perry.in.ua/products-dir/grain-dryers-s",
    accessDate: "2026-12-12",
    scope: {
      uk: "Гравітаційний змішаний потік, верхній буфер, конічні короби, 70–75% сушіння / 25–30% охолодження (серія), оцинкована сталь, ПЛК.",
      en: "Gravity mixed-flow, top buffer, conical air ducts, 70–75% drying / 25–30% cooling (series ref), galvanized steel, PLC.",
    },
  },
  {
    id: "SRC-ASPIRATOR",
    title: {
      uk: "Perry Україна: Аспіратори попереднього очищення",
      en: "Perry Ukraine: Pre-Cleaning Aspirators",
    },
    urlOrPath: "https://perry.in.ua/products-dir/aspirator-cleaners",
    accessDate: "2026-12-12",
    scope: {
      uk: "Конфігурації 30 / 60 / 150 т/год, гравітаційно-поперечне продування, полікарбонатна оглядова панель.",
      en: "30 / 60 / 150 t/h configurations, cross-flow gravity separation, polycarbonate inspection panel.",
    },
  },
  {
    id: "SRC-ANTEKSTROY",
    title: {
      uk: "Антекстрой + матеріали процесу продажу",
      en: "Antekstroy + Sales Process Deck",
    },
    urlOrPath: "https://antek-stroy.com.ua/ua/",
    accessDate: "2026-12-12",
    scope: {
      uk: "Технологічний ланцюг (Етап 3), контекст захисту КП (Етап 4–5), візуальні орієнтири конструктиву.",
      en: "Technological chain (Sales Stage 3), proposal defense context (Stage 4–5), exterior visual cues.",
    },
  },
];
