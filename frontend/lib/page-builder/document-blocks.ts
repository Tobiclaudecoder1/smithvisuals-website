import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pageDocuments, pages } from "@/lib/db/schema/pages";
import {
  getBuilderRegistryKeys,
  getDefaultPropsForBuilderComponent,
} from "@/components/pagebuilder/shared/component-registry";
import { PAGE_TYPE_BUILDER } from "./page-types";
import { normalizeBuilderSlug } from "./reserved-slugs";
import { pageDocumentSchema, type PageDocument } from "./page-document";
import { PageDocumentConflictError, saveBuilderPageToDatabase } from "./api/save-page";
import type { BuilderStatus } from "./types";

/**
 * Blockoperationen auf einer Builder-Seite — auf dem Page Document, nicht auf
 * `page_sections`.
 *
 * WARUM ES DIESE DATEI GIBT: Builder-Seiten liegen seit dem Cutover als ein
 * JSON-Dokument in `page_documents` (Entwurf + veroeffentlichter Stand, mit
 * Revision). `lib/page-builder/append-block.ts` schreibt weiterhin in die
 * normalisierten Tabellen `page_sections`/`components_section` — die liest fuer
 * Builder-Seiten aber niemand mehr. Ein Block, dort angefuegt, taucht weder im
 * Editor noch auf der Seite auf. Fuer CODE-Seiten (landing_page & Co.) sind
 * diese Tabellen weiter richtig (siehe `lib/site/builder-extras.tsx`); nur fuer
 * Builder-Seiten sind sie tot. Deshalb zwei Pfade und ein Dispatcher darueber
 * in `lib/mcp/tools.ts`, statt einen Pfad, der die Haelfte der Seiten still
 * ins Leere schreibt.
 *
 * KEINE Guards: Repository-Code. Wer aufruft, hat geprueft, wer fragt — die
 * Admin-Action ueber `requireAdminAccess()`, `/api/mcp` und `/api/v1` ueber ihr
 * Token.
 *
 * NEBENWIRKUNG, die man kennen muss: `saveBuilderPageToDatabase` schreibt bei
 * `status = 'published'` Entwurf UND veroeffentlichten Stand. Eine Aenderung an
 * einer veroeffentlichten Seite ist also sofort oeffentlich — genau wie beim
 * Speichern im Editor. Bei einem Entwurf bleibt sie im Entwurf.
 */

/** Ein Block, wie ihn die Schnittstellen nach aussen zeigen. */
export type DocumentBlock = {
  /** Stabil ueber Umsortierungen hinweg, solange das Dokument stableIds fuehrt. */
  id: string;
  componentKey: string;
  props: Record<string, unknown>;
  /** 0-basierte Position der Sektion im Dokument. */
  position: number;
};

type LoadedDocument = {
  pageId: number;
  slug: string;
  status: BuilderStatus;
  document: PageDocument;
  /** 0 = es gibt noch keine Dokumentzeile; der Save legt sie dann an. */
  revision: number;
  locale: string;
};

const EMPTY_DOCUMENT: PageDocument = {
  schemaVersion: 1,
  title: null,
  css: null,
  maxWidth: null,
  maxWidthMobile: null,
  gutterX: null,
  gutterXMobile: null,
  style: {},
  sections: [],
};

export async function isBuilderPage(slug: string): Promise<boolean> {
  const [row] = await db
    .select({ pageType: pages.pageType })
    .from(pages)
    .where(eq(pages.slug, normalizeBuilderSlug(slug)))
    .limit(1);
  return row?.pageType === PAGE_TYPE_BUILDER;
}

/** Laedt Seite und Entwurfsdokument. `null`, wenn es die Seite nicht gibt. */
export async function loadBuilderDocument(
  slug: string,
  locale = "de",
): Promise<LoadedDocument | null> {
  const normalized = normalizeBuilderSlug(slug);
  const [page] = await db
    .select({
      id: pages.id,
      slug: pages.slug,
      title: pages.title,
      status: pages.status,
      pageType: pages.pageType,
    })
    .from(pages)
    .where(eq(pages.slug, normalized))
    .limit(1);
  if (!page || page.pageType !== PAGE_TYPE_BUILDER) return null;

  const [row] = await db
    .select({ document: pageDocuments.draftDocument, revision: pageDocuments.revision })
    .from(pageDocuments)
    .where(and(eq(pageDocuments.pageId, page.id), eq(pageDocuments.locale, locale)))
    .limit(1);

  // Ein unlesbares Dokument ist ein Datenfehler, kein leeres Dokument: es
  // stillschweigend durch `{}` zu ersetzen, wuerde beim naechsten Save die
  // ganze Seite loeschen.
  const document = row?.document
    ? (pageDocumentSchema.parse(row.document) as PageDocument)
    : EMPTY_DOCUMENT;

  return {
    pageId: page.id,
    slug: page.slug,
    status: (page.status === "published" ? "published" : "draft") as BuilderStatus,
    // Der Titel aus `pages` ist der Rueckfall, wenn das Dokument keinen hat.
    // OHNE DAS loescht jeder Schreibvorgang den Seitentitel: der Save-Pfad
    // schreibt `pages.title = document.title`, und eine frisch per API
    // angelegte Seite hat ihren Titel in `pages`, aber noch kein Dokument.
    document: { ...document, title: document.title ?? page.title },
    revision: row?.revision ?? 0,
    locale,
  };
}

/**
 * Flache Blockliste. Ein Block ist EINE Komponente, unabhaengig davon, wie
 * viele davon in derselben Sektion liegen — das ist die Sicht, die eine
 * Redaktion (und ein Modell) hat.
 */
export function documentBlocks(document: PageDocument): DocumentBlock[] {
  const out: DocumentBlock[] = [];
  document.sections.forEach((section, sectionIndex) => {
    (section.components ?? []).forEach((component, componentIndex) => {
      out.push({
        id: blockId(section, component, sectionIndex, componentIndex),
        componentKey: component.componentKey ?? "",
        props: (component.instanceProps ?? component.props ?? {}) as Record<string, unknown>,
        position: sectionIndex,
      });
    });
  });
  return out;
}

/**
 * Bevorzugt die stableId der Komponente. Ohne sie bleibt nur die Position —
 * die verschiebt sich beim Einfuegen, deshalb ist sie nur der Notnagel fuer
 * Dokumente aus der Zeit vor den stableIds.
 */
function blockId(
  section: { stableId?: string },
  component: { stableId?: string },
  sectionIndex: number,
  componentIndex: number,
): string {
  return component.stableId ?? section.stableId ?? `s${sectionIndex}c${componentIndex}`;
}

/** Bequemer Lesepfad: Bloecke einer Builder-Seite, leer wenn es sie nicht gibt. */
export async function builderPageBlocks(slug: string): Promise<DocumentBlock[]> {
  const loaded = await loadBuilderDocument(slug);
  return loaded ? documentBlocks(loaded.document) : [];
}

type Located = { sectionIndex: number; componentIndex: number };

function locate(document: PageDocument, id: string): Located | null {
  const positional = /^s(\d+)c(\d+)$/.exec(id);
  for (const [sectionIndex, section] of document.sections.entries()) {
    const list = section.components ?? [];
    for (const [componentIndex, component] of list.entries()) {
      if (blockId(section, component, sectionIndex, componentIndex) === id) {
        return { sectionIndex, componentIndex };
      }
    }
  }
  if (positional) {
    const sectionIndex = Number(positional[1]);
    const componentIndex = Number(positional[2]);
    const section = document.sections[sectionIndex];
    if (section?.components?.[componentIndex]) return { sectionIndex, componentIndex };
  }
  return null;
}

/** Dokument → Save-Payload. Feld fuer Feld, damit kein Feld still verloren geht. */
function toPayload(loaded: LoadedDocument, document: PageDocument) {
  return {
    locale: loaded.locale,
    expectedRevision: loaded.revision,
    status: loaded.status,
    title: document.title,
    css: document.css,
    maxWidth: document.maxWidth,
    maxWidthMobile: document.maxWidthMobile,
    gutterX: document.gutterX,
    gutterXMobile: document.gutterXMobile,
    style: document.style,
    sections: document.sections,
  };
}

/**
 * Warum es scheiterte — als Wert, nicht als Text.
 *
 * Der Aufrufer muss 404 von 409 unterscheiden koennen. Das aus der
 * Fehlermeldung zu raten (`error.includes("nicht gefunden")`) haelt genau so
 * lange, bis jemand eine Meldung umformuliert; danach antwortet die
 * Schnittstelle still mit dem falschen Status.
 */
export type BlockWriteFailure = "not_found" | "conflict" | "invalid";

export type BlockWriteResult =
  | { ok: true; blockId: string; position: number; revision: number; before: PageDocument }
  | { ok: false; error: string; reason: BlockWriteFailure };

/**
 * Haengt einen Block an. Ein Block bekommt IMMER eine eigene Sektion — das ist
 * die Struktur, die der Editor beim Platzieren ebenfalls erzeugt, und sie macht
 * `atIndex` eindeutig (Position zwischen Sektionen, nicht innerhalb einer).
 */
export async function addBlockToDocument(opts: {
  slug: string;
  componentKey: string;
  props?: Record<string, unknown>;
  atIndex?: number | null;
}): Promise<BlockWriteResult> {
  const componentKey = opts.componentKey.trim();
  if (!getBuilderRegistryKeys().includes(componentKey)) {
    return {
      ok: false,
      reason: "invalid",
      error:
        `Komponente "${componentKey}" gibt es nicht. ` +
        `Gueltige Keys liefert list_blocks bzw. GET /api/v1/components.`,
    };
  }

  const loaded = await loadBuilderDocument(opts.slug);
  if (!loaded) return { ok: false, reason: "not_found", error: `Builder-Seite "${opts.slug}" nicht gefunden.` };

  const before = structuredClone(loaded.document);
  const sections = [...loaded.document.sections];
  const target =
    opts.atIndex === null || opts.atIndex === undefined
      ? sections.length
      : Math.max(0, Math.min(Math.trunc(opts.atIndex), sections.length));

  const componentStableId = randomUUID();
  sections.splice(target, 0, {
    stableId: randomUUID(),
    components: [
      {
        stableId: componentStableId,
        componentKey,
        // Defaults einfrieren wie der Editor: eine spaetere Aenderung an den
        // Komponenten-Defaults erreicht bestehende Bloecke dann nicht mehr.
        instanceProps: {
          ...getDefaultPropsForBuilderComponent(componentKey),
          ...(opts.props ?? {}),
        },
      },
    ],
  });

  return save(loaded, { ...loaded.document, sections }, componentStableId, target, before);
}

export async function removeBlockFromDocument(opts: {
  slug: string;
  blockId: string;
}): Promise<BlockWriteResult> {
  const loaded = await loadBuilderDocument(opts.slug);
  if (!loaded) return { ok: false, reason: "not_found", error: `Builder-Seite "${opts.slug}" nicht gefunden.` };

  const found = locate(loaded.document, opts.blockId);
  if (!found) return { ok: false, reason: "not_found", error: `Block "${opts.blockId}" gibt es auf dieser Seite nicht.` };

  const before = structuredClone(loaded.document);
  const sections = structuredClone(loaded.document.sections);
  const section = sections[found.sectionIndex];
  if (!section) return { ok: false, reason: "not_found", error: `Block "${opts.blockId}" gibt es auf dieser Seite nicht.` };
  section.components = (section.components ?? []).filter((_, i) => i !== found.componentIndex);
  // Eine Sektion ohne Komponenten ist im Editor eine Geisterzeile — mit weg.
  if (section.components.length === 0) sections.splice(found.sectionIndex, 1);

  return save(loaded, { ...loaded.document, sections }, opts.blockId, found.sectionIndex, before);
}

export async function updateBlockPropsInDocument(opts: {
  slug: string;
  blockId: string;
  props: Record<string, unknown>;
  merge: (base: Record<string, unknown>, patch: Record<string, unknown>) => Record<string, unknown>;
}): Promise<BlockWriteResult> {
  const loaded = await loadBuilderDocument(opts.slug);
  if (!loaded) return { ok: false, reason: "not_found", error: `Builder-Seite "${opts.slug}" nicht gefunden.` };

  const found = locate(loaded.document, opts.blockId);
  if (!found) return { ok: false, reason: "not_found", error: `Block "${opts.blockId}" gibt es auf dieser Seite nicht.` };

  const before = structuredClone(loaded.document);
  const sections = structuredClone(loaded.document.sections);
  const component = sections[found.sectionIndex]?.components?.[found.componentIndex];
  if (!component) return { ok: false, reason: "not_found", error: `Block "${opts.blockId}" gibt es auf dieser Seite nicht.` };
  const current = (component.instanceProps ?? component.props ?? {}) as Record<string, unknown>;
  const merged = opts.merge(current, opts.props);
  component.instanceProps = merged;
  // Das Legacy-Feld nur pflegen, wenn es schon da ist — sonst waeren gleich
  // zwei Wahrheiten im Dokument, und die zweite driftet.
  if (component.props !== undefined) component.props = merged;

  return save(loaded, { ...loaded.document, sections }, opts.blockId, found.sectionIndex, before);
}

/**
 * Status einer Builder-Seite setzen — ueber den Save-Pfad, nicht per UPDATE.
 *
 * `pages.status` allein zu setzen reicht nicht: der oeffentliche Lesepfad
 * verlangt zusaetzlich ein `published_document`. Eine Seite waere sonst laut
 * Datenbank veroeffentlicht und im Browser ein 404.
 */
export async function setBuilderPageStatus(
  slug: string,
  status: BuilderStatus,
): Promise<{ error: string | null }> {
  const loaded = await loadBuilderDocument(slug);
  if (!loaded) return { error: `Builder-Seite "${slug}" nicht gefunden.` };
  try {
    await saveBuilderPageToDatabase(loaded.slug, {
      ...toPayload(loaded, loaded.document),
      status,
    });
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Statuswechsel fehlgeschlagen." };
  }
}

/** Spielt ein ganzes Dokument zurueck — die Ruecknahme jeder Blockaenderung. */
export async function restoreDocument(opts: {
  slug: string;
  document: PageDocument;
}): Promise<{ error: string | null }> {
  const loaded = await loadBuilderDocument(opts.slug);
  if (!loaded) return { error: `Builder-Seite "${opts.slug}" existiert nicht mehr.` };

  const document = pageDocumentSchema.parse(opts.document) as PageDocument;
  try {
    await saveBuilderPageToDatabase(loaded.slug, toPayload(loaded, document));
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Ruecknahme fehlgeschlagen." };
  }
}

async function save(
  loaded: LoadedDocument,
  document: PageDocument,
  id: string,
  position: number,
  before: PageDocument,
): Promise<BlockWriteResult> {
  try {
    const result = await saveBuilderPageToDatabase(loaded.slug, toPayload(loaded, document));
    return { ok: true, blockId: id, position, revision: result.revision, before };
  } catch (err) {
    // Der Revisionskonflikt ist der interessante Fall: jemand hat waehrenddessen
    // im Editor gespeichert. Blind ueberschreiben waere hier falsch — der
    // Aufrufer liest neu und entscheidet. Nach aussen ist das ein 409.
    return {
      ok: false,
      reason: err instanceof PageDocumentConflictError ? "conflict" : "invalid",
      error: err instanceof Error ? err.message : "Speichern fehlgeschlagen.",
    };
  }
}
