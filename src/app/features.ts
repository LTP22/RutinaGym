/**
 * The app's sections, in tab-bar order. Adding a feature = one import + one entry here.
 * Example for the future:  import { nutritionFeature } from "@/features/nutrition";
 */
import { calendarFeature } from "@/features/calendar";
import { coachFeature } from "@/features/coach";
import { progressFeature } from "@/features/progress";
import { settingsFeature } from "@/features/settings";
import { workoutFeature } from "@/features/workout";
import type { FeatureTab } from "./feature";

export const FEATURES: FeatureTab[] = [workoutFeature, calendarFeature, progressFeature, coachFeature, settingsFeature];
