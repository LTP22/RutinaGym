/** AI coach: chat with the whole training context (Gemini via the "coach" Edge Function). */
import type { FeatureTab } from "@/app/feature";
import { SparkleIcon } from "@/core/ui/icons";
import { CoachView } from "./ui/CoachView";

export const coachFeature: FeatureTab = { id: "coach", label: "Coach", Icon: SparkleIcon, View: CoachView };
