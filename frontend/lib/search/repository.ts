import { sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pageRoute } from "@/lib/admin/page-editor-data";
import { getModuleConfig } from "@/lib/modules/module-store";
import type { SearchOptions, SearchResult } from "./types";

const MIN_QUERY_LENGTH = 2;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

/**
 * ts_headline ohne Hervorhebungs-Markup: StartSel/StopSel sind leer, das
 * Ergebnis ist reiner Text. Damit gibt es im Snippet nichts zu sanitizen und
 * die /search-Seite kommt ohne dangerouslySetInnerHTML aus.
 */
const HEADLINE_OPTS =
  'StartSel="", StopSel="", MaxWords=32, MinWords=12, ShortWord=3, MaxFragments=1, FragmentDelimiter=" … "';

type SearchRow = {
  type: "page" | "blog";
  title: string;
  page_type: string | null;
  slug: string;
  snippet: string | null;
  rank: number;
};

/**
 * Volltextsuche über veröffentlichte Seiten und Blog-Beiträge.
 *
 * authz: `status = 'published'` ist die Autorisierungsgrenze dieser Funktion —
 * Entwürfe dürfen nie in Ergebnissen auftauchen. Nicht aufweichen; diese
 * Funktion speist eine öffentliche Route ohne Session.
 *
 * Die Nutzereingabe geht ausschließlich als Bind-Parameter in
 * `websearch_to_tsquery` (verkraftet Anführungszeichen, "-" und Operatoren
 * ohne Syntaxfehler — anders als `to_tsquery`).
 */
export async function searchSite(
  query: string,
  { limit = DEFAULT_LIMIT }: SearchOptions = {},
): Promise<SearchResult[]> {
  const q = query.trim();
  if (q.length < MIN_QUERY_LENGTH) return [];

  const take = Math.min(Math.max(Math.trunc(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const blogEnabled = (await getModuleConfig()).blog;

  const res = await db.execute<SearchRow>(sql`
    WITH q AS (SELECT websearch_to_tsquery('german', ${q}) AS tsq)
    SELECT * FROM (
      SELECT 'page'::text AS type,
             coalesce(nullif(btrim(p.title), ''), p.slug) AS title,
             p.page_type AS page_type,
             p.slug AS slug,
             ts_headline(
               'german',
               -- Pages.search_vector indexiert default_props::text.
               -- translate() entklammert das JSON gerade so weit, dass der
               -- Ausschnitt lesbar wird. Ein echter Text-Extraktor lohnt erst,
               -- wenn Seiten-Snippets wirklich stören.
               coalesce(p.title, '') || ' ' ||
                 translate(coalesce(p.default_props::text, ''), '{}[]",:', '       '),
               q.tsq, ${HEADLINE_OPTS}
             ) AS snippet,
             ts_rank(p.search_vector, q.tsq) AS rank
      FROM pages p, q
      WHERE p.status = 'published' AND p.search_vector @@ q.tsq
      UNION ALL
      SELECT 'blog'::text,
             b.title,
             NULL::text,
             b.slug,
             ts_headline(
               'german',
               coalesce(b.excerpt, '') || ' ' || coalesce(b.content, ''),
               q.tsq, ${HEADLINE_OPTS}
             ),
             ts_rank(b.search_vector, q.tsq)
      FROM blog_posts b, q
      WHERE ${blogEnabled}::boolean
        AND b.status = 'published'
        AND b.search_vector @@ q.tsq
    ) r
    ORDER BY rank DESC, title ASC
    LIMIT ${take}
  `);

  return res.rows.map((row) => ({
    type: row.type,
    title: row.title,
    url: row.type === "blog" ? `/blog/${row.slug}` : pageRoute(row.page_type ?? "", row.slug),
    snippet: row.snippet?.trim() ?? "",
    rank: Number(row.rank),
  }));
}
