/** Settings: account, rest, alarm, storage, backup. */
import type { FeatureTab } from "@/app/feature";
import { SettingsIcon } from "@/core/ui/icons";
import { SettingsView } from "./ui/SettingsView";

export const settingsFeature: FeatureTab = { id: "set", label: "Ajustes", Icon: SettingsIcon, View: SettingsView };
