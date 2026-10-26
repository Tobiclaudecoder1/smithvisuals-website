import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { components, componentsSection, pageSections, pages } from "@/lib/db/schema";
import { getDefaultPropsForBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { revalidateQuietly } from "@/lib/mcp/cache-safe";

/**
 * Einen Block an eine CODE-Seite anfuegen (landing_page & Co.) — also in die
 * normalisierten Tabellen `page_sections`/`components_section`, die
 * `lib/site/builder-extras.tsx` rendert.
 *
 * NICHT fuer Builder-Seiten. Deren Inhalt liegt seit dem Cutover als ein
 * JSON-Dokument in `page_documents`; ein Block hier waere erfolgreich
 * geschrieben und trotzdem unsichtbar. Der Pfad dafuer ist
 * `lib/page-builder/document-blocks.ts`, und wer die beiden auseinanderhaelt,
 * ist der Dispatcher in `lib/mcp/tools.ts`.
 *
 * KEINE Guards hier, das ist ein Repository. Wer es aufruft, hat vorher geprueft,
 * wer fragt: die Admin-Action ueber `requireAdminApiAuth()`, der MCP-Endpunkt
 * ueber sein Token.
 *
 * Warum neu und nicht die alte Fassung: die legte Section und Komponente in
 * ZWEI getrennten Inserts an. Faellt der zweite aus, bleibt eine leere Section
 * stehen, die im Editor als Geisterzeile auftaucht. Ausserdem konnte sie nur
 * hinten anfuegen und setzte `instance_props` immer auf `{}` — der Block kam
 * also ohne jeden Inhalt in die Seite, waehrend der Editor beim Platzieren die
 * Defaults als Instanz-Props einfriert. Beides ist hier behoben.
 *
 * Zum Einfrieren der Defaults: das ist Absicht und entspricht dem Editor. Eine
 * spaetere Aenderung an `components.default_props` erreicht bestehende Blöcke
 * dadurch nicht mehr — genau so, wie eine Redaktion es erwartet.
 */

export type AppendBlockResult =
  | { ok: true; pageSectionId: number; sortOrder: number }
  | { ok: false; error: string };

export async function appendBlockToPage(opts: {
  slug: string;
  componentKey: string;
  /** Start-Props. Werden ueber die Defaults der Komponente gelegt. */
  instanceProps?: Record<string, unknown>;
  /** 0-basierte Zielposition. Ohne Angabe: ans Ende. */
  atIndex?: number | null;
}): Promise<AppendBlockResult> {
  const slug = opts.slug.trim();
  const componentKey = opts.componentKey.trim();

  try {
    return await db.transaction(async (tx) => {
      const [page] = await tx
        .select({ id: pages.id })
        .from(pages)
        .where(eq(pages.slug, slug))
        .limit(1);
      if (!page) return { ok: false as const, error: `Seite "${slug}" nicht gefunden.` };

      const [comp] = await tx
        .select({ id: components.id, defaultProps: components.defaultProps })
        .from(components)
        .where(and(eq(components.key, componentKey), eq(components.isActive, true)))
        .limit(1);
      if (!comp) {
        return {
          ok: false as const,
          error:
            `Komponente "${componentKey}" nicht gefunden oder inaktiv. ` +
            `Verfuegbare Keys liefert das Werkzeug list_blocks.`,
        };
      }

      // Vorhandene Sections in Reihenfolge — daraus ergibt sich die Einfuegestelle.
      const existing = await tx
        .select({ id: pageSections.id, sortOrder: pageSections.sortOrder })
        .from(pageSections)
        .where(eq(pageSections.pageId, page.id))
        .orderBy(asc(pageSections.sortOrder));

      const target =
        opts.atIndex === null || opts.atIndex === undefined
          ? existing.length
          : Math.max(0, Math.min(Math.trunc(opts.atIndex), existing.length));

      // Platz schaffen: alles ab der Zielposition eins nach hinten.
      if (target < existing.length) {
        await tx
          .update(pageSections)
          .set({ sortOrder: sql`${pageSections.sortOrder} + 1` })
          .where(and(eq(pageSections.pageId, page.id), gte(pageSections.sortOrder, target)));
      }

      const [sectionRow] = await tx
        .insert(pageSections)
        .values({ pageId: page.id, name: componentKey, sortOrder: target })
        .returning({ id: pageSections.id });

      // Defaults einfrieren wie der Editor: Code-Registry zuerst, DB als
      // Rueckfall, darueber die uebergebenen Props.
      const registryDefaults = getDefaultPropsForBuilderComponent(componentKey) ?? {};
      const dbDefaults = (comp.defaultProps ?? {}) as Record<string, unknown>;
      const instanceProps = {
        ...dbDefaults,
        ...registryDefaults,
        ...(opts.instanceProps ?? {}),
      };

      await tx.insert(componentsSection).values({
        pageSectionId: sectionRow.id,
        componentId: comp.id,
        sortOrder: 0,
        instanceProps,
      });

      return { ok: true as const, pageSectionId: sectionRow.id, sortOrder: target };
    });
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : "Insert fehlgeschlagen." };
  } finally {
    // Ausserhalb der Transaktion: Cache-Invalidierung ist kein DB-Vorgang.
    revalidateQuietly(slug);
  }
}

/** Gegenstueck fuer die Ruecknahme — entfernt genau die angelegte Section. */
export async function removeBlockBySectionId(pageSectionId: number, slug?: string): Promise<void> {
  await db.delete(pageSections).where(eq(pageSections.id, pageSectionId));
  if (slug) revalidateQuietly(slug);
}
