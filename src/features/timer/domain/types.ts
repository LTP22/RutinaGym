export type Tone = "beep" | "bell" | "alarm";
export interface AlertSettings {
  sound: boolean;
  /** 0..1 */
  volume: number;
  tone: Tone;
  warn10: boolean;
  vibrate: boolean;
  /** Keep the screen on while a rest is running (a locked phone freezes web apps, so no alarm). */
  keepAwake: boolean;
}
export const DEFAULT_ALERT: AlertSettings = { sound: true, volume: 0.6, tone: "beep", warn10: false, vibrate: true, keepAwake: true };
