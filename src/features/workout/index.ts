/** Workout feature (Entrenar): routine, today's sets, history. */
import { TrainIcon } from "@/core/ui/icons";
import type { FeatureTab } from "@/app/feature";
import { TrainView } from "./ui/TrainView";

export const workoutFeature: FeatureTab = { id: "train", label: "Entrenar", Icon: TrainIcon, View: TrainView };
