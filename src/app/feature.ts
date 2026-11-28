import type { ComponentType, SVGProps } from "react";

/**
 * A top-level section of the app (a tab). To add a new one — e.g. a calorie tracker — create
 * src/features/<name>/ with its domain/ and ui/ folders, export a FeatureTab from its index.ts and add
 * it to the list in app/features.ts. See docs/ARCHITECTURE.md.
 */
export interface FeatureTab {
  id: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  View: ComponentType;
}
