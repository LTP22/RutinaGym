/**
 * Bottom sheets (panels that slide up). One at a time, opened imperatively:
 *   openSheet(<EditExerciseSheet id={…} />)
 * While a sheet is open the page behind is frozen in place and the sheet can be swiped down to close.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { create } from "zustand";

interface SheetState { node: ReactNode | null; open: boolean; key: number }
const useSheet = create<SheetState>(() => ({ node: null, open: false, key: 0 }));

export function openSheet(node: ReactNode) {
  useSheet.setState((s) => ({ node, open: true, key: s.key + 1 }));
}
export function closeSheet() {
  const a = document.activeElement as HTMLElement | null;
  if (a?.blur && a.closest?.(".sheet")) a.blur();
  useSheet.setState({ open: false });
}
export const isSheetOpen = () => useSheet.getState().open;

let lockY: number | null = null;
function lockPage() {
  if (lockY !== null) return;
  lockY = window.scrollY;
  Object.assign(document.body.style, { position: "fixed", top: -lockY + "px", left: "0", right: "0" });
}
function unlockPage() {
  if (lockY === null) return;
  const y = lockY;
  lockY = null;
  Object.assign(document.body.style, { position: "", top: "", left: "", right: "" });
  window.scrollTo(0, y);
}

export function SheetHost() {
  const { node, open, key } = useSheet();
  const sheetRef = useRef<HTMLElement>(null), scrimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) lockPage();
    else unlockPage();
    const s = sheetRef.current;
    if (s) { s.style.transform = ""; if (open) s.scrollTop = 0; }
    if (scrimRef.current) scrimRef.current.style.opacity = "";
  }, [open, key]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape" && useSheet.getState().open) closeSheet(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // swipe down to close (from the top edge, or anywhere once the content is scrolled to the top)
  useEffect(() => {
    const sheet = sheetRef.current!, scrim = scrimRef.current!;
    let sy = 0, dy = 0, t0 = 0, active = false, tracking = false;
    const start = (ev: TouchEvent) => {
      if (!useSheet.getState().open) return;
      tracking = true; sy = ev.touches[0].clientY; dy = 0; t0 = Date.now();
      const t = ev.target as Element;
      active = sheet.scrollTop <= 0 || !!t.closest(".grip, h2");
    };
    const move = (ev: TouchEvent) => {
      if (!tracking || !active) return;
      dy = ev.touches[0].clientY - sy;
      if (dy <= 0) { if (sheet.style.transform) { sheet.style.transform = ""; scrim.style.opacity = ""; } if (sheet.scrollTop > 0) active = false; return; }
      if (sheet.scrollTop > 0) { active = false; return; }
      ev.preventDefault();
      sheet.style.transition = "none";
      sheet.style.transform = `translateY(${dy}px)`;
      scrim.style.opacity = String(Math.max(0, 1 - dy / 400));
    };
    const end = () => {
      if (!tracking) return;
      tracking = false;
      sheet.style.transition = "";
      if (!active) return;
      const fast = dy > 40 && dy / Math.max(1, Date.now() - t0) > 0.5;
      if (dy > 110 || fast) { sheet.style.transform = "translateY(110%)"; scrim.style.opacity = "0"; setTimeout(closeSheet, 230); }
      else { sheet.style.transform = ""; scrim.style.opacity = ""; }
      active = false;
    };
    sheet.addEventListener("touchstart", start, { passive: true });
    sheet.addEventListener("touchmove", move, { passive: false });
    sheet.addEventListener("touchend", end, { passive: true });
    sheet.addEventListener("touchcancel", end, { passive: true });
    return () => {
      sheet.removeEventListener("touchstart", start);
      sheet.removeEventListener("touchmove", move);
      sheet.removeEventListener("touchend", end);
      sheet.removeEventListener("touchcancel", end);
    };
  }, []);

  return (
    <>
      <div ref={scrimRef} className={"scrim" + (open ? " open" : "")} onClick={closeSheet} />
      <section ref={sheetRef} className={"sheet" + (open ? " open" : "")} role="dialog" aria-modal="true" aria-hidden={!open}>
        <div className="grip" />
        <div key={key}>{node}</div>
      </section>
    </>
  );
}
