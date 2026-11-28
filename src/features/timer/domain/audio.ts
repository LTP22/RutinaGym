/** Alarm sounds synthesized with Web Audio (no audio files). iOS requires unlock() inside a tap. */
import { vibrate } from "@/core/lib/dom";
import type { AlertSettings, Tone } from "./types";

let ctx: AudioContext | null = null;
export function unlockAudio() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
  } catch { /* no audio */ }
}
function note(freq: number, start: number, dur: number, peak: number, type: OscillatorType = "sine") {
  const c = ctx!, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq; o.connect(g); g.connect(c.destination);
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.02);
}
export function playTone(tone: Tone | null, volume: number, short = false) {
  const v = Math.max(0.0002, volume);
  try {
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();
    if (short) { note(1046, 0, 0.15, v * 0.6); return; }
    if (tone === "bell") [0, 0.6].forEach((d) => { note(784, d, 1.2, v * 0.7); note(1568, d, 0.8, v * 0.25); note(2352, d, 0.4, v * 0.1); });
    else if (tone === "alarm") for (let i = 0; i < 6; i++) note(i % 2 ? 1175 : 880, i * 0.18, 0.16, v, "square");
    else [0, 0.25, 0.5].forEach((d) => note(880, d, 0.18, v * 0.8));
  } catch { /* ignore */ }
}
/** End-of-rest alert: sound and/or vibration as configured. */
export function alertDone(a: AlertSettings) {
  if (a.sound) playTone(a.tone, a.volume);
  if (a.vibrate) vibrate([250, 120, 250, 120, 400]);
}
