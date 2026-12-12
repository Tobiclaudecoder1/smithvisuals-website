// ---------------------------------------------------------------------------
// FAQ-Seite (/faq) — Code-Default der Seite „faq". Hier stehen alle Fragen;
// die Startseite zeigt die mit Häkchen „Auf der Startseite“.
// Editierbar unter /admin/seiten/faq, Schema: lib/site/schemas/faq.ts.
// ---------------------------------------------------------------------------

import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "./merge-content";
import { FAQ_DEFAULTS, type FaqContent, type FaqItem } from "./home/faq";

export type FaqPageContent = { faq: FaqContent };

export const FAQ_PAGE_DEFAULTS: FaqPageContent = { faq: FAQ_DEFAULTS };

export async function getFaqPage(): Promise<{ content: FaqPageContent; pageProps: Record<string, unknown> }> {
  const { props } = await getPageDefaults("faq");
  const pageProps = (props ?? {}) as Record<string, unknown>;
  return { content: mergeContent(FAQ_PAGE_DEFAULTS, pageProps), pageProps };
}

/** Fragen für die Kurzfassung auf der Startseite. */
export async function getFeaturedFaqItems(): Promise<FaqItem[]> {
  const { content } = await getFaqPage();
  return content.faq.items.filter((i) => i.featured);
}
