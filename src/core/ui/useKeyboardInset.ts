import { useEffect } from "react";

/**
 * Tracks the on-screen keyboard. Sets the CSS variable --kb (height covered by the keyboard) so
 * fixed elements can sit right above it. iOS keeps the page height and overlays the keyboard
 * (visualViewport shrinks); Android usually resizes the page (then --kb stays 0).
 * `onOpen` runs when the keyboard finishes opening.
 */
export function useKeyboardInset(onOpen?: () => void) {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let lastKb = 0;
    const update = () => {
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty("--kb", kb + "px");
      if (kb > 80 && lastKb <= 80) onOpen?.();
      lastKb = kb;
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    update();
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      document.documentElement.style.removeProperty("--kb");
    };
  }, [onOpen]);
}
