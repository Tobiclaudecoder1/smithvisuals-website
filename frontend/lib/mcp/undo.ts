import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { components, componentsSection, pageSections, pages } from "@/lib/db/schema";
import { restoreDocument, setBuilderPageStatus } from "@/lib/page-builder/document-blocks";
import { PAGE_TYPE_BUILDER } from "@/lib/page-builder/page-types";
import type { PageDocument } from "@/lib/page-builder/page-document";
import { updatePageProps } from "@/lib/pages/revisions";
import { revalidateQuietly } from "@/lib/mcp/cache-safe";
import { setSetting } from "@/lib/settings/settings-store";
import type { UndoPayload } from "./audit";

/**
 * Ruecknahme einer MCP-Aenderung.
 *
 * Jeder Zweig spielt genau den Zustand zurueck, den das Werkzeug vorher
 * gesichert hat. Das ist hier billig, weil alles Daten sind — eine Version
 * zurueck ist ein UPDATE, kein Deployment.
 *
 * KEINE Guards: die Server Action, die das aufruft, prueft den Admin.
 */
export async function applyUndo(payload: UndoPayload): Promise<{ error: string | null }> {
  switch (payload.kind) {
    case "page_props": {
      const { error } = await updatePageProps(payload.slug, "mcp-undo", () => ({
        defaultProps: (payload.defaultProps ?? {}) as Record<string, unknown>,
      }));
      if (!error) revalidateQuietly(payload.slug);
      return { error };
    }

    case "page_section_added": {
      // Der Block kam dazu — die Ruecknahme entfernt ihn wieder.
      // components_section haengt per ON DELETE CASCADE dran.
      await db.delete(pageSections).where(eq(pageSections.id, payload.pageSectionId));
      return { error: null };
    }

    case "page_section_removed": {
      const [page] = await db
        .select({ id: pages.id })
        .from(pages)
        .where(eq(pages.slug, payload.slug))
        .limit(1);
      if (!page) return { error: `Seite "${payload.slug}" existiert nicht mehr.` };

      return db.transaction(async (tx) => {
        const [section] = await tx
          .insert(pageSections)
          .values({ pageId: page.id, name: payload.name, sortOrder: payload.sortOrder })
          .returning({ id: pageSections.id });

        for (const c of payload.contents) {
          if (!c.componentKey) continue;
          const [comp] = await tx
            .select({ id: components.id })
            .from(components)
            .where(eq(components.key, c.componentKey))
            .limit(1);
          // Wurde die Komponente zwischenzeitlich geloescht, ist der Block
          // nicht wiederherstellbar — lieber die Section leer lassen als die
          // ganze Ruecknahme scheitern.
          if (!comp) continue;
          await tx.insert(componentsSection).values({
            pageSectionId: section.id,
            componentId: comp.id,
            sortOrder: c.sortOrder,
            instanceProps: (c.instanceProps ?? {}) as Record<string, unknown>,
          });
        }
        revalidateQuietly(payload.slug);
        return { error: null };
      });
    }

    case "page_created": {
      // Die Seite entstand durch den Aufruf — die Ruecknahme loescht sie.
      // Bewusst nur, wenn sie noch leer ist: hat jemand danach Inhalte
      // angelegt, waere das Loeschen ein Datenverlust, den niemand erwartet.
      const [page] = await db
        .select({ id: pages.id })
        .from(pages)
        .where(eq(pages.slug, payload.slug))
        .limit(1);
      if (!page) return { error: null };

      const sections = await db
        .select({ id: pageSections.id })
        .from(pageSections)
        .where(eq(pageSections.pageId, page.id))
        .limit(1);
      if (sections.length > 0) {
        return {
          error:
            `Seite "${payload.slug}" hat inzwischen Inhalte. ` +
            `Ruecknahme abgelehnt — bitte im Seiten-Editor loeschen, wenn das gewollt ist.`,
        };
      }

      await db.delete(pages).where(eq(pages.id, page.id));
      revalidateQuietly(payload.slug);
      return { error: null };
    }

    case "page_document": {
      // Das ganze Dokument zurueck. Schlaegt fehl, wenn die Seite inzwischen
      // weg ist — dann gibt es nichts mehr, worauf man es einspielen koennte.
      const { error } = await restoreDocument({
        slug: payload.slug,
        document: payload.document as PageDocument,
      });
      if (!error) revalidateQuietly(payload.slug);
      return { error };
    }

    case "component_props": {
      const updated = await db
        .update(componentsSection)
        .set({ instanceProps: (payload.instanceProps ?? {}) as Record<string, unknown> })
        .where(eq(componentsSection.id, payload.componentsSectionId))
        .returning({ id: componentsSection.id });
      if (updated.length === 0) return { error: "Der Block existiert nicht mehr." };
      revalidateQuietly(payload.slug);
      return { error: null };
    }

    case "page_status": {
      const [page] = await db
        .select({ id: pages.id, pageType: pages.pageType })
        .from(pages)
        .where(eq(pages.slug, payload.slug))
        .limit(1);
      if (!page) return { error: `Seite "${payload.slug}" existiert nicht mehr.` };

      if (page.pageType === PAGE_TYPE_BUILDER) {
        const { error } = await setBuilderPageStatus(payload.slug, payload.status);
        if (error) return { error };
      } else {
        await db.update(pages).set({ status: payload.status }).where(eq(pages.id, page.id));
      }
      revalidateQuietly(payload.slug);
      return { error: null };
    }

    case "setting": {
      return setSetting(payload.key, payload.value);
    }

    default: {
      // Erschoepfend: ein neuer Undo-Typ ohne Handler faellt beim Bauen auf.
      const exhaustive: never = payload;
      return { error: `Unbekannter Ruecknahme-Typ: ${JSON.stringify(exhaustive)}` };
    }
  }
}
