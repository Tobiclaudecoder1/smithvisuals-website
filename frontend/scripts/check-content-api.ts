// ---------------------------------------------------------------------------
// Regression-Check der REST-Schnittstelle /api/v1.
//
//   npx tsx scripts/check-content-api.ts
//
// Ruft die echten Route-Handler mit echten `Request`s auf — derselbe Code, den
// ein `curl` trifft. Braucht eine laufende Datenbank (docker compose up -d).
//
// Geprueft werden die Eigenschaften, an denen diese Schnittstelle scheitern
// wuerde, ohne dass es jemandem auffaellt:
//   1. anonym gibt es nichts (401), und ein Nur-Lese-Token schreibt nicht (403)
//   2. ein Block, per API angelegt, landet im PAGE DOCUMENT — nicht in den
//      normalisierten Tabellen, die fuer Builder-Seiten niemand mehr liest.
//      Genau das war der Fehler der ersten Fassung: erfolgreicher Aufruf,
//      unveraenderte Seite.
//   3. eine Prop-Aenderung kommt im Dokument an und ist einzeln zuruecknehmbar
//   4. Veroeffentlichen schreibt `published_document` — sonst gilt die Seite
//      als veroeffentlicht und ist oeffentlich ein 404
//   5. Modul aus → 404, auch mit gueltigem Token
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

const SLUG = "zz-check-content-api";
const ip = () => `198.51.100.${Math.floor(Math.random() * 254) + 1}`;

function req(method: string, path: string, body?: unknown, token?: string): Request {
  const headers: Record<string, string> = { "x-forwarded-for": ip() };
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  return new Request(`http://localhost:3000/api/v1${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function main() {
  const { and, asc, eq, like, or } = await import("drizzle-orm");
  const { db } = await import("../lib/db/client");
  const { pages, pageDocuments } = await import("../lib/db/schema/pages");
  const { rateLimits, systemSettings } = await import("../lib/db/schema");
  const { mcpTokens, mcpAuditLog } = await import("../lib/db/schema/mcp");
  const { createMcpToken } = await import("../lib/mcp/tokens");
  const { getSetting, setSetting } = await import("../lib/settings/settings-store");
  const { getBuilderRegistryKeys } = await import("../components/pagebuilder/shared/component-registry");
  const { applyUndo } = await import("../lib/mcp/undo");
  const { getUndoPayload } = await import("../lib/mcp/audit");

  const pagesRoute = await import("../app/api/v1/pages/route");
  const pageRoute = await import("../app/api/v1/pages/[slug]/route");
  const statusRoute = await import("../app/api/v1/pages/[slug]/status/route");
  const blocksRoute = await import("../app/api/v1/pages/[slug]/blocks/route");
  const blockRoute = await import("../app/api/v1/pages/[slug]/blocks/[blockId]/route");
  const rootRoute = await import("../app/api/v1/route");

  const componentKey = getBuilderRegistryKeys()[0];
  assert.ok(componentKey, "Komponenten-Registry ist leer");

  const savedModules = await getSetting<Record<string, boolean>>("modules");
  const setModule = (on: boolean) => setSetting("modules", { ...(savedModules ?? {}), mcp: on });

  const clearLimits = () =>
    db.delete(rateLimits).where(or(like(rateLimits.route, "api/v1%"), like(rateLimits.route, "api/mcp%")));

  const cleanup = async () => {
    await db.delete(pages).where(eq(pages.slug, SLUG));
    await db.delete(pages).where(eq(pages.slug, `${SLUG}-nope`));
    await db.delete(mcpTokens).where(like(mcpTokens.name, `${SLUG}%`));
    await db.delete(mcpAuditLog).where(like(mcpAuditLog.tokenName, `${SLUG}%`));
    await clearLimits();
  };

  await cleanup();
  await setModule(true);

  const { plaintext: rw } = await createMcpToken({ name: `${SLUG} rw`, canWrite: true });
  const { plaintext: ro } = await createMcpToken({ name: `${SLUG} ro`, canWrite: false });

  const slugCtx = () => ({ params: Promise.resolve({ slug: SLUG }) });

  try {
    // ── 1. Anonym und Nur-Lese ────────────────────────────────────────────
    {
      const anon = await pagesRoute.GET(req("GET", "/pages"));
      assert.equal(anon.status, 401, "anonymer Lesezugriff wurde durchgelassen");
      assert.ok(
        anon.headers.get("www-authenticate")?.includes("Bearer"),
        "401 ohne WWW-Authenticate — der Aufrufer weiss nicht, was fehlt",
      );

      const bogus = await pagesRoute.GET(req("GET", "/pages", undefined, "ncms_nichtechtnichtecht"));
      assert.equal(bogus.status, 401, "erfundenes Token wurde akzeptiert");

      const readOnlyWrite = await pagesRoute.POST(
        req("POST", "/pages", { slug: `${SLUG}-nope`, title: "Nope" }, ro),
      );
      assert.equal(readOnlyWrite.status, 403, "Nur-Lese-Token durfte schreiben");
      const [ghost] = await db.select().from(pages).where(eq(pages.slug, `${SLUG}-nope`));
      assert.equal(ghost, undefined, "403 und trotzdem geschrieben");

      const ok = await pagesRoute.GET(req("GET", "/pages", undefined, ro));
      assert.equal(ok.status, 200, "Nur-Lese-Token durfte nicht lesen");
    }

    // ── 2. Seite anlegen ──────────────────────────────────────────────────
    {
      const res = await pagesRoute.POST(req("POST", "/pages", { slug: SLUG, title: "API Check" }, rw));
      assert.equal(res.status, 201, await res.clone().text());
      const [row] = await db
        .select({ status: pages.status, type: pages.pageType })
        .from(pages)
        .where(eq(pages.slug, SLUG));
      assert.equal(row?.type, "builder_page");
      assert.equal(row?.status, "draft", "neue Seiten muessen Entwurf sein");

      const again = await pagesRoute.POST(req("POST", "/pages", { slug: SLUG, title: "Zweimal" }, rw));
      assert.equal(again.status, 409, "doppelter Slug muss 409 sein, nicht 500");
    }

    // ── 3. Block anlegen — im DOKUMENT, nicht in page_sections ────────────
    let blockId = "";
    {
      const res = await blocksRoute.POST(
        req("POST", `/pages/${SLUG}/blocks`, { componentKey }, rw),
        slugCtx(),
      );
      assert.equal(res.status, 201, await res.clone().text());
      const body = (await res.json()) as { blockId: string; revision: number };
      blockId = body.blockId;
      assert.ok(blockId, "kein blockId in der Antwort");

      const [page] = await db
        .select({ id: pages.id, title: pages.title })
        .from(pages)
        .where(eq(pages.slug, SLUG));
      // Der Save-Pfad schreibt `pages.title = document.title`. Eine frisch
      // angelegte Seite hat ihren Titel in `pages`, aber noch kein Dokument —
      // ohne Rueckfall loescht der erste Block den Titel.
      assert.equal(page?.title, "API Check", "der Seitentitel hat das Anlegen eines Blocks nicht ueberlebt");
      const [doc] = await db
        .select({ draft: pageDocuments.draftDocument })
        .from(pageDocuments)
        .where(and(eq(pageDocuments.pageId, page!.id), eq(pageDocuments.locale, "de")));
      const draft = doc?.draft as
        | { sections: Array<{ components: Array<{ componentKey: string }> }> }
        | undefined;
      assert.ok(draft, "kein Page Document angelegt — der Block landete ins Leere");
      assert.equal(draft!.sections.length, 1);
      assert.equal(draft!.sections[0]!.components[0]!.componentKey, componentKey);
    }

    // ── 4. get_page zeigt den Block mit derselben Kennung ─────────────────
    {
      const res = await pageRoute.GET(req("GET", `/pages/${SLUG}`, undefined, ro), slugCtx());
      assert.equal(res.status, 200);
      const body = (await res.json()) as { blocks: Array<{ id: string }>; pageType: string };
      assert.equal(body.blocks.length, 1);
      assert.equal(body.blocks[0]!.id, blockId, "die Kennung aus dem Anlegen findet sich nicht wieder");
    }

    // ── 5. Props aendern, und die Aenderung zuruecknehmen ─────────────────
    {
      const marker = "zz-api-check-ueberschrift";
      const res = await blockRoute.PATCH(
        req("PATCH", `/pages/${SLUG}/blocks/${blockId}`, { props: { title: marker } }, rw),
        { params: Promise.resolve({ slug: SLUG, blockId }) },
      );
      assert.equal(res.status, 200, await res.clone().text());

      const readDraft = async () => {
        const [page] = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, SLUG));
        const [doc] = await db
          .select({ draft: pageDocuments.draftDocument })
          .from(pageDocuments)
          .where(eq(pageDocuments.pageId, page!.id));
        return JSON.stringify(doc?.draft ?? {});
      };
      assert.ok((await readDraft()).includes(marker), "die Prop-Aenderung steht nicht im Dokument");

      // Die Ruecknahme laeuft ueber denselben Protokolleintrag wie im Admin.
      const [entry] = await db
        .select({ id: mcpAuditLog.id })
        .from(mcpAuditLog)
        .where(and(eq(mcpAuditLog.tool, "update_block_props"), eq(mcpAuditLog.ok, true)))
        .orderBy(asc(mcpAuditLog.createdAt));
      assert.ok(entry, "kein Protokolleintrag fuer den schreibenden Aufruf");
      const payload = await getUndoPayload(entry!.id);
      assert.ok(payload, "der Eintrag hat keinen Vorzustand — nicht ruecknehmbar");
      const undone = await applyUndo(payload!);
      assert.equal(undone.error, null, undone.error ?? "");
      assert.ok(!(await readDraft()).includes(marker), "Ruecknahme hat den Text nicht zurueckgeholt");
    }

    // ── 6. Veroeffentlichen schreibt published_document ───────────────────
    {
      const res = await statusRoute.PUT(
        req("PUT", `/pages/${SLUG}/status`, { status: "published" }, rw),
        slugCtx(),
      );
      assert.equal(res.status, 200, await res.clone().text());

      const [page] = await db
        .select({ id: pages.id, status: pages.status })
        .from(pages)
        .where(eq(pages.slug, SLUG));
      assert.equal(page?.status, "published");
      const [doc] = await db
        .select({ published: pageDocuments.publishedDocument })
        .from(pageDocuments)
        .where(eq(pageDocuments.pageId, page!.id));
      assert.ok(
        doc?.published,
        "Seite gilt als veroeffentlicht, hat aber kein published_document — oeffentlich waere das ein 404",
      );
    }

    // ── 7. Block entfernen ────────────────────────────────────────────────
    {
      const res = await blockRoute.DELETE(
        req("DELETE", `/pages/${SLUG}/blocks/${blockId}`, undefined, rw),
        { params: Promise.resolve({ slug: SLUG, blockId }) },
      );
      assert.equal(res.status, 200, await res.clone().text());

      const after = await pageRoute.GET(req("GET", `/pages/${SLUG}`, undefined, ro), slugCtx());
      const body = (await after.json()) as { blocks: unknown[] };
      assert.equal(body.blocks.length, 0, "der Block ist noch da");

      const missing = await blockRoute.DELETE(
        req("DELETE", `/pages/${SLUG}/blocks/${blockId}`, undefined, rw),
        { params: Promise.resolve({ slug: SLUG, blockId }) },
      );
      assert.equal(missing.status, 404, "ein nicht existierender Block muss 404 sein, nicht 500");
    }

    // ── 8. Kaputte Eingaben sind 400, nicht 500 ───────────────────────────
    {
      const noBody = await pagesRoute.POST(req("POST", "/pages", undefined, rw));
      assert.equal(noBody.status, 400);

      const wrongShape = await pagesRoute.POST(req("POST", "/pages", { slug: 42 }, rw));
      assert.equal(wrongShape.status, 400);
      const body = (await wrongShape.json()) as { error: { code: string; details?: unknown } };
      assert.equal(body.error.code, "invalid_request");
      assert.ok(body.error.details, "400 ohne Details — der Aufrufer raet, welches Feld falsch ist");
    }

    // ── 9. Modul aus → 404, auch mit gueltigem Token ──────────────────────
    {
      await setModule(false);
      const res = await rootRoute.GET(req("GET", "", undefined, rw));
      assert.equal(res.status, 404, "abgeschaltetes Modul antwortet weiter");
      const list = await pagesRoute.GET(req("GET", "/pages", undefined, rw));
      assert.equal(list.status, 404);
      await setModule(true);
    }

    console.log("scripts/check-content-api.ts: alle Checks bestanden");
  } finally {
    await cleanup();
    if (savedModules) await setSetting("modules", savedModules);
    else await db.delete(systemSettings).where(eq(systemSettings.key, "modules"));
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
