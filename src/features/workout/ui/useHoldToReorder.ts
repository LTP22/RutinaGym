/**
 * Press and hold a card for half a second, then move it to reorder. A quick swipe just scrolls the
 * page as usual. Works with touch and with a mouse. Siblings slide out of the way while dragging.
 */
import { useCallback, useRef } from "react";
import { vibrate } from "@/core/lib/dom";
import { setDragging } from "@/app/busy";

const HOLD_MS = 500, MOVE_TOL = 10;
let suppressClickUntil = 0;
/** Click handlers call this so the tap that ends a long press doesn't toggle the card. */
export const clickSuppressed = () => Date.now() < suppressClickUntil;

interface Drag { move(y: number): void; end(): void }

function beginDrag(startY: number, cardEl: HTMLElement, onDrop: (from: number, to: number) => void): Drag | null {
  const list = cardEl.parentElement!, cards = Array.from(list.children) as HTMLElement[];
  const idx = cards.indexOf(cardEl);
  if (idx < 0) return null;
  const rects = cards.map((x) => x.getBoundingClientRect());
  const startScroll = window.scrollY, shiftH = rects[idx].height + 10;
  let lastY = startY, target = idx, raf = 0;
  setDragging(true);
  cardEl.classList.add("dragging");
  document.body.classList.add("drag-active");
  vibrate(15);
  const layout = () => {
    const dy = lastY - startY + (window.scrollY - startScroll);
    cardEl.style.transform = `translateY(${dy}px) scale(1.02)`;
    const center = rects[idx].top + rects[idx].height / 2 + dy;
    target = idx;
    cards.forEach((_, j) => {
      if (j === idx) return;
      const mid = rects[j].top + rects[j].height / 2;
      if (j < idx && center < mid) target = Math.min(target, j);
      if (j > idx && center > mid) target = Math.max(target, j);
    });
    cards.forEach((x, j) => {
      if (j === idx) return;
      let sh = 0;
      if (idx < target && j > idx && j <= target) sh = -shiftH;
      if (idx > target && j < idx && j >= target) sh = shiftH;
      x.style.transform = sh ? `translateY(${sh}px)` : "";
    });
  };
  const tick = () => {
    let edge = 0;
    if (lastY < 110) edge = -Math.ceil((110 - lastY) / 8);
    else if (lastY > window.innerHeight - 170) edge = Math.ceil((lastY - (window.innerHeight - 170)) / 8);
    if (edge) { window.scrollBy(0, edge); layout(); }
    raf = requestAnimationFrame(tick);
  };
  layout();
  raf = requestAnimationFrame(tick);
  return {
    move(y) { lastY = y; layout(); },
    end() {
      cancelAnimationFrame(raf);
      cards.forEach((x) => (x.style.transform = ""));
      cardEl.classList.remove("dragging");
      document.body.classList.remove("drag-active");
      setDragging(false);
      if (target !== idx) { onDrop(idx, target); vibrate(8); }
    },
  };
}

/** Returns a ref callback for the press target (the card header). */
export function useHoldToReorder(onDrop: (from: number, to: number) => void) {
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;
  return useCallback((handle: HTMLElement | null) => {
    if (!handle) return;
    const cardEl = handle.closest(".card") as HTMLElement;
    let timer: ReturnType<typeof setTimeout> | null = null, sx = 0, sy = 0, drag: Drag | null = null;
    const clear = () => { if (timer) clearTimeout(timer); timer = null; cardEl.classList.remove("pressing"); };
    const finish = () => { clear(); if (drag) { drag.end(); drag = null; suppressClickUntil = Date.now() + 350; } };
    const arm = (x: number, y: number) => {
      sx = x; sy = y;
      cardEl.classList.add("pressing");
      timer = setTimeout(() => { timer = null; cardEl.classList.remove("pressing"); drag = beginDrag(sy, cardEl, (a, b) => dropRef.current(a, b)); }, HOLD_MS);
    };
    const moved = (x: number, y: number) => Math.abs(x - sx) > MOVE_TOL || Math.abs(y - sy) > MOVE_TOL;
    handle.addEventListener("touchstart", (ev) => { if (ev.touches.length === 1) arm(ev.touches[0].clientX, ev.touches[0].clientY); }, { passive: true });
    handle.addEventListener("touchmove", (ev) => {
      const t = ev.touches[0];
      if (drag) { ev.preventDefault(); drag.move(t.clientY); return; }
      if (timer && moved(t.clientX, t.clientY)) clear(); // it's a scroll
    }, { passive: false });
    handle.addEventListener("touchend", finish);
    handle.addEventListener("touchcancel", finish);
    handle.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType !== "mouse" || ev.button !== 0) return;
      arm(ev.clientX, ev.clientY);
      const mm = (e2: PointerEvent) => { if (drag) drag.move(e2.clientY); else if (timer && moved(e2.clientX, e2.clientY)) clear(); };
      const mu = () => { window.removeEventListener("pointermove", mm); window.removeEventListener("pointerup", mu); finish(); };
      window.addEventListener("pointermove", mm);
      window.addEventListener("pointerup", mu);
    });
    handle.addEventListener("contextmenu", (ev) => ev.preventDefault());
  }, []);
}
