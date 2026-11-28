/** Progress feature: summary, weekly volume, muscles, records, per-exercise detail. */
import type { FeatureTab } from "@/app/feature";
import { ProgressIcon } from "@/core/ui/icons";
import { ProgressView } from "./ui/ProgressView";

export const progressFeature: FeatureTab = { id: "prog", label: "Progreso", Icon: ProgressIcon, View: ProgressView };
export { openExerciseProgress } from "./ui/progressUi";
