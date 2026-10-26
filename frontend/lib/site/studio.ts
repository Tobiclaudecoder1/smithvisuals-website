import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "./merge-content";
import { STUDIO_DEFAULTS, type StudioContent } from "./studio-content";

/** Stammdaten des Studios aus der Seite „kontakt" (Gruppe `studio`). */
export async function getStudio(): Promise<StudioContent> {
  const { props } = await getPageDefaults("kontakt");
  return mergeContent(STUDIO_DEFAULTS, (props ?? {}).studio);
}
