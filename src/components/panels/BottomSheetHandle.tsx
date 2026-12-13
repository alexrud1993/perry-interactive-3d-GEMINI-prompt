import { useRef, type PointerEvent } from "react";
import { TRANSLATIONS } from "../../i18n/translations";
import { useAppState, type SheetState } from "../../state/AppStateContext";

const NEXT_STATE: Record<SheetState, SheetState> = {
  collapsed: "half",
  half: "expanded",
  expanded: "collapsed",
};

export function BottomSheetHandle() {
  const { language, sheetState, setSheetState } = useAppState();
  const startY = useRef<number | null>(null);
  const swiped = useRef(false);
  const t = TRANSLATIONS[language];

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    startY.current = event.clientY;
    swiped.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (startY.current === null) return;
    const delta = event.clientY - startY.current;
    startY.current = null;
    if (Math.abs(delta) < 28) return;
    swiped.current = true;
    if (delta < 0) {
      setSheetState(sheetState === "collapsed" ? "half" : "expanded");
    } else {
      setSheetState("collapsed");
    }
  };

  return (
    <button
      type="button"
      className="bottom-sheet-handle"
      aria-label={sheetState === "expanded" ? t.sheetCollapse : t.sheetExpand}
      aria-expanded={sheetState !== "collapsed"}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        startY.current = null;
      }}
      onClick={() => {
        if (swiped.current) {
          swiped.current = false;
          return;
        }
        setSheetState(NEXT_STATE[sheetState]);
      }}
    >
      <span className="bottom-sheet-grip" aria-hidden="true" />
      <span className="bottom-sheet-handle-label">
        {sheetState === "collapsed" ? t.sheetExpand : t.sheetCollapse}
      </span>
    </button>
  );
}
