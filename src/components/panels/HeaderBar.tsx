import { type KeyboardEvent, useRef } from "react";
import { TRANSLATIONS, type AppTab } from "../../i18n/translations";
import { useAppState } from "../../state/AppStateContext";
import type { QualityPreference } from "../../utils/qualityTier";

const TAB_ORDER: AppTab[] = ["complex", "cycle", "inside", "angles"];

export function HeaderBar() {
  const {
    language,
    setLanguage,
    activeTab,
    setActiveTab,
    qualityPref,
    setQualityPref,
    setCleanView,
    labelsVisible,
    setLabelsVisible,
    studioPlate,
    setStudioPlate,
  } = useAppState();
  const t = TRANSLATIONS[language];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const tabLabels: Record<AppTab, string> = {
    complex: t.tabComplex,
    cycle: t.tabCycle,
    inside: t.tabInside,
    angles: t.tabAngles,
  };

  const qualityChoices: Array<{ id: QualityPreference; label: string }> = [
    { id: "auto", label: t.qualityAuto },
    { id: "high", label: t.qualityHigh },
    { id: "eco", label: t.qualityEco },
  ];

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = TAB_ORDER.indexOf(activeTab);
    if (idx < 0) return;

    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TAB_ORDER.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TAB_ORDER.length - 1;

    if (nextIdx >= 0) {
      e.preventDefault();
      setActiveTab(TAB_ORDER[nextIdx]);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <header className="topbar">
      <div className="brand-co">
        <img
          src={`${import.meta.env.BASE_URL}branding/perry-logo.png`}
          alt="PERRY Engineering Excellence"
          width={98}
          height={26}
          className="brand-logo-perry"
        />
        <span className="brand-divider" aria-hidden="true" />
        <img
          src={`${import.meta.env.BASE_URL}branding/antekstroy-logo.png`}
          alt={t.antekAlt}
          width={92}
          height={19}
          className="brand-logo-antek"
        />
      </div>

      <div
        className="tablist"
        role="tablist"
        aria-label={t.tablistAria}
        onKeyDown={handleKeyDown}
      >
        {TAB_ORDER.map((tabId, i) => {
          const selected = activeTab === tabId;
          return (
            <button
              key={tabId}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${tabId}`}
              aria-selected={selected}
              aria-controls="workspace-tabpanel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tabId)}
            >
              {tabLabels[tabId]}
            </button>
          );
        })}
      </div>

      <div className="topbar-right">
        <div
          className="segmented quality-seg"
          role="group"
          aria-label={t.qualityLabel}
        >
          {qualityChoices.map((q) => (
            <button
              key={q.id}
              type="button"
              className="seg-btn"
              aria-pressed={qualityPref === q.id}
              onClick={() => setQualityPref(q.id)}
            >
              {q.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="header-icon-toggle labels-toggle"
          aria-pressed={labelsVisible}
          aria-label={labelsVisible ? t.labelsOn : t.labelsOff}
          title={labelsVisible ? t.labelsOn : t.labelsOff}
          onClick={() => setLabelsVisible(!labelsVisible)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 5.5h16M4 12h10M4 18.5h7" />
            <circle cx="18" cy="12" r="2.2" />
            <circle cx="15" cy="18.5" r="1.2" />
          </svg>
          <span>{labelsVisible ? t.labelsOn : t.labelsOff}</span>
        </button>
        <button
          type="button"
          className="header-icon-toggle clean-toggle"
          aria-label={t.cleanView}
          title={`${t.cleanView} (H)`}
          onClick={() => {
            if (studioPlate) setStudioPlate(null);
            setCleanView(true);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2.8 12s3.4-6.2 9.2-6.2 9.2 6.2 9.2 6.2-3.4 6.2-9.2 6.2S2.8 12 2.8 12Z" />
            <circle cx="12" cy="12" r="2.6" />
          </svg>
          <span>{t.cleanView}</span>
        </button>
        <div className="segmented" role="group" aria-label={t.langGroupAria}>
          <button
            type="button"
            className="seg-btn"
            lang="uk"
            aria-label="Українська"
            aria-pressed={language === "uk"}
            onClick={() => setLanguage("uk")}
          >
            UA
          </button>
          <button
            type="button"
            className="seg-btn"
            lang="en"
            aria-label="English"
            aria-pressed={language === "en"}
            onClick={() => setLanguage("en")}
          >
            EN
          </button>
        </div>
      </div>
    </header>
  );
}
