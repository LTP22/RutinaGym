/** Small browser helpers shared by features. */
export function vibrate(pattern: number | number[]) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* not supported (iOS) */
  }
}
export function blurActiveInput() {
  const a = document.activeElement as HTMLElement | null;
  if (a && a.matches && a.matches("input,textarea")) a.blur();
}
export function isTyping(within?: Element | null): boolean {
  const a = document.activeElement;
  return !!a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && (!within || within.contains(a));
}
