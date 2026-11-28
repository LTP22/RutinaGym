/** Calendar feature: month view, day details, logging past sessions. */
import type { FeatureTab } from "@/app/feature";
import { CalendarIcon } from "@/core/ui/icons";
import { CalendarView } from "./ui/CalendarView";

export const calendarFeature: FeatureTab = { id: "cal", label: "Calendario", Icon: CalendarIcon, View: CalendarView };
