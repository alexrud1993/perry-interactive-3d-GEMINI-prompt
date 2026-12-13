import { TRANSLATIONS } from "../../i18n/translations";
import { useAppState } from "../../state/AppStateContext";

export function DisclaimerPill() {
  const { language } = useAppState();
  const t = TRANSLATIONS[language];

  return (
    <>
      <button
        type="button"
        className="model-note-pill"
        {...({ popovertarget: "model-disclaimer" } as Record<string, string>)}
      >
        {t.prelimBadge}
      </button>

      <div
        id="model-disclaimer"
        {...({ popover: "auto" } as Record<string, string>)}
        aria-labelledby="popTitle"
      >
        <div className="popover-logos">
          <img
            src={`${import.meta.env.BASE_URL}branding/perry-logo.png`}
            alt="PERRY Engineering Excellence"
            width={113}
            height={30}
            className="pop-logo-perry"
          />
          <img
            src={`${import.meta.env.BASE_URL}branding/antekstroy-logo.png`}
            alt={t.antekAlt}
            width={106}
            height={22}
            className="pop-logo-antek"
          />
        </div>
        <p className="popover-partner">{t.partnerBanner}</p>
        <h2 className="popover-title" id="popTitle">
          {t.popTitle}
        </h2>
        <p style={{ margin: "0 0 14px", color: "var(--ink-muted)" }}>{t.popBody}</p>
        <button
          type="button"
          className="btn btn-primary"
          {...({
            popovertarget: "model-disclaimer",
            popovertargetaction: "hide",
          } as Record<string, string>)}
        >
          {t.btnClose}
        </button>
      </div>
    </>
  );
}
