/** Rest timer feature: public API for other features. */
export { RestTimer } from "./components/RestTimer";
export { startRest } from "./domain/timerStore";
export { unlockAudio, playTone, alertDone } from "./domain/audio";
export type { AlertSettings, Tone } from "./domain/types";
