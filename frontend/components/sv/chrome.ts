import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "@/lib/site/merge-content";
import { CHROME_DEFAULTS, type ChromeContent } from "@/lib/site/home/chrome";

/** Navigation und Footer aus der Seite „home" (Gruppe `chrome`). */
export async function getChrome(): Promise<ChromeContent> {
  const { props } = await getPageDefaults("home");
  return mergeContent(CHROME_DEFAULTS, (props ?? {}).chrome);
}
