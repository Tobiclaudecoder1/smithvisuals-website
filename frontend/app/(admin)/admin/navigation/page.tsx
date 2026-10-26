import Loading from "@/components/layout/loading";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { navItems as navItemsTable } from "@/lib/db/schema/nav";
import { pages as pagesTable } from "@/lib/db/schema/pages";
import { revalidateNavRoutes } from "@/lib/page-builder/cache";
import { unstable_noStore as noStore } from "next/cache";
import { LOCALES, DEFAULT_LOCALE } from "@/lib/i18n/config";
import { Suspense } from "react";
import NavItemsClient from "./nav-items-client";
import NavigationTabs from "@/components/admin/navigation/navigation-tabs";

export const metadata = { title: "Menüpunkte | Admin" };

export type DbNavItem = {
  id: number;
  key: string;
  label: string;
  /** Per-locale label overrides, e.g. { en: "...", tr: "..." }. Falls back to `label`. */
  labels: Record<string, string> | null;
  href: string | null;
  parent_id: number | null;
  sort_order: number;
  is_active: boolean;
  scopes: string[];
  opens_new_tab: boolean;
  badge: string | null;
  icon_name: string | null;
  /** Mega-menu teaser text (German base). */
  description: string | null;
  /** Per-locale teaser overrides, mirrors `labels`. */
  descriptions: Record<string, string> | null;
  /** Mega-menu image URL. */
  image_url: string | null;
};

type NavOrderRow = { id: number; parent_id: number | null; sort_order: number };
type NavReorderUpdate = { id: number; sort_order: number; parent_id: number | null };
type NavParentUpdate = { id: number; parent_id: number | null };

// AUTHZ: nav_items RLS was `public read active` for anon + service_role for all
// writes. Everything on this page ran on the service-role client, so RLS was
// already bypassed; the gate is requireAdminAccess() in the (admin) layout and
// repeated in every server action below. Reads here intentionally include
// inactive rows — this is the admin editor.
const dbError = (err: unknown) =>
  err instanceof Error ? err.message : "Unknown database error";

function parseSortOrderFormValue(value: FormDataEntryValue | null | undefined): number {
  if (typeof value !== "string") return 0;
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return 0;
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.trunc(parsed));
}

async function getGlobalTemporarySortOrder(): Promise<{ value: number; error: string | null }> {
  try {
    const [row] = await db
      .select({ sortOrder: navItemsTable.sortOrder })
      .from(navItemsTable)
      .orderBy(desc(navItemsTable.sortOrder))
      .limit(1);
    const maxExistingSort = Number(row?.sortOrder ?? 0);
    const safeMax = Number.isFinite(maxExistingSort) ? maxExistingSort : 0;
    return { value: safeMax + 1000, error: null };
  } catch (err) {
    return { value: 0, error: dbError(err) };
  }
}

function needsNormalization(rows: NavOrderRow[]): boolean {
  const grouped = new Map<string, NavOrderRow[]>();
  for (const row of rows) {
    const key = row.parent_id === null ? "root" : `parent:${row.parent_id}`;
    const bucket = grouped.get(key);
    if (bucket) {
      bucket.push(row);
    } else {
      grouped.set(key, [row]);
    }
  }

  for (const groupRows of grouped.values()) {
    const sorted = groupRows
      .slice()
      .sort((aRow, bRow) => aRow.sort_order - bRow.sort_order || aRow.id - bRow.id);
    for (const [index, row] of sorted.entries()) {
      if (row.sort_order !== index) return true;
    }
  }

  return false;
}

async function fetchParentRows(
  parentId: number | null,
): Promise<{ rows: NavOrderRow[]; error: string | null }> {
  try {
    const rows = await db
      .select({
        id: navItemsTable.id,
        parent_id: navItemsTable.parentId,
        sort_order: navItemsTable.sortOrder,
      })
      .from(navItemsTable)
      .where(
        parentId === null
          ? isNull(navItemsTable.parentId)
          : eq(navItemsTable.parentId, parentId),
      )
      .orderBy(asc(navItemsTable.sortOrder), asc(navItemsTable.id));
    return { rows, error: null };
  } catch (err) {
    return { rows: [], error: dbError(err) };
  }
}

async function persistSiblingOrder(
  orderedIds: number[],
  currentSortById: Map<number, number>,
): Promise<string | null> {
  const changed = orderedIds
    .map((itemId, index) => ({ itemId, index, currentSort: currentSortById.get(itemId) }))
    .filter((entry) => entry.currentSort !== entry.index);

  if (changed.length === 0) return null;

  const currentValues = Array.from(currentSortById.values());
  const maxExisting = currentValues.length > 0 ? Math.max(...currentValues) : -1;

  try {
    // Two passes: park the movers above every existing value first, then drop
    // them onto their final index — nav_items has no unique (parent, sort_order)
    // constraint, but the old code did this and the intermediate state is what
    // keeps a partially-applied reorder readable.
    for (const [tempOffset, entry] of changed.entries()) {
      await db
        .update(navItemsTable)
        .set({ sortOrder: maxExisting + tempOffset + 1 })
        .where(eq(navItemsTable.id, entry.itemId));
    }

    for (const entry of changed) {
      await db
        .update(navItemsTable)
        .set({ sortOrder: entry.index })
        .where(eq(navItemsTable.id, entry.itemId));
    }
  } catch (err) {
    return dbError(err);
  }
  return null;
}

async function placeItemAtIndex(
  parentId: number | null,
  itemId: number,
  requestedIndex: number,
): Promise<string | null> {
  const siblingsResult = await fetchParentRows(parentId);
  if (siblingsResult.error) return siblingsResult.error;

  const siblingIds = siblingsResult.rows
    .map((row) => row.id)
    .filter((siblingId) => siblingId !== itemId);
  const boundedIndex = Math.max(
    0,
    Math.min(Number.isFinite(requestedIndex) ? Math.trunc(requestedIndex) : 0, siblingIds.length),
  );
  siblingIds.splice(boundedIndex, 0, itemId);

  const currentSortById = new Map<number, number>(
    siblingsResult.rows.map((row) => [row.id, row.sort_order]),
  );
  if (!currentSortById.has(itemId)) {
    currentSortById.set(itemId, -1);
  }

  return persistSiblingOrder(siblingIds, currentSortById);
}

async function normalizeParentOrder(
  parentId: number | null,
): Promise<string | null> {
  const siblingsResult = await fetchParentRows(parentId);
  if (siblingsResult.error) return siblingsResult.error;
  const siblingIds = siblingsResult.rows.map((row) => row.id);
  const currentSortById = new Map<number, number>(
    siblingsResult.rows.map((row) => [row.id, row.sort_order]),
  );
  return persistSiblingOrder(siblingIds, currentSortById);
}

async function normalizeAllSiblingOrders(): Promise<string | null> {
  let rows: NavOrderRow[];
  try {
    rows = await db
      .select({
        id: navItemsTable.id,
        parent_id: navItemsTable.parentId,
        sort_order: navItemsTable.sortOrder,
      })
      .from(navItemsTable)
      // NULLS FIRST matches PostgREST's default ascending order, which put the
      // root items (parent_id IS NULL) first.
      .orderBy(
        sql`${navItemsTable.parentId} asc nulls first`,
        asc(navItemsTable.sortOrder),
        asc(navItemsTable.id),
      );
  } catch (err) {
    return dbError(err);
  }

  const grouped = new Map<string, NavOrderRow[]>();
  for (const row of rows) {
    const key = row.parent_id === null ? "root" : `parent:${row.parent_id}`;
    const bucket = grouped.get(key);
    if (bucket) {
      bucket.push(row);
    } else {
      grouped.set(key, [row]);
    }
  }

  for (const rows of grouped.values()) {
    const currentSortById = new Map<number, number>(rows.map((row) => [row.id, row.sort_order]));
    const orderedIds = rows
      .slice()
      .sort((aRow, bRow) => aRow.sort_order - bRow.sort_order || aRow.id - bRow.id)
      .map((row) => row.id);
    const orderError = await persistSiblingOrder(orderedIds, currentSortById);
    if (orderError) return orderError;
  }

  return null;
}

async function hasParentCycle(
  updates: NavParentUpdate[],
): Promise<{ hasCycle: boolean; error: string | null }> {
  let rows: Array<{ id: number; parent_id: number | null }>;
  try {
    rows = await db
      .select({ id: navItemsTable.id, parent_id: navItemsTable.parentId })
      .from(navItemsTable);
  } catch (err) {
    return { hasCycle: false, error: dbError(err) };
  }

  const parentById = new Map<number, number | null>();
  for (const row of rows) {
    parentById.set(row.id, row.parent_id ?? null);
  }

  for (const update of updates) {
    if (!parentById.has(update.id)) continue;
    parentById.set(update.id, update.parent_id);
  }

  for (const startId of parentById.keys()) {
    const seen = new Set<number>();
    let cursor: number | null = startId;
    while (cursor !== null) {
      if (seen.has(cursor)) return { hasCycle: true, error: null };
      seen.add(cursor);
      cursor = parentById.get(cursor) ?? null;
    }
  }

  return { hasCycle: false, error: null };
}

export default function AdminNavigationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Menüpunkte werden geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminNavigationContent />
    </Suspense>
  );
}

async function AdminNavigationContent() {
  noStore();
  await requireAdminAccess();

  const fetchNavItems = async (): Promise<DbNavItem[]> =>
    (await db
      .select({
        id: navItemsTable.id,
        key: navItemsTable.key,
        label: navItemsTable.label,
        labels: navItemsTable.labels,
        href: navItemsTable.href,
        parent_id: navItemsTable.parentId,
        sort_order: navItemsTable.sortOrder,
        is_active: navItemsTable.isActive,
        scopes: navItemsTable.scopes,
        opens_new_tab: navItemsTable.opensNewTab,
        badge: navItemsTable.badge,
        icon_name: navItemsTable.iconName,
        description: navItemsTable.description,
        descriptions: navItemsTable.descriptions,
        image_url: navItemsTable.imageUrl,
      })
      .from(navItemsTable)
      .orderBy(asc(navItemsTable.sortOrder))) as DbNavItem[];

  let navItems: DbNavItem[];
  try {
    navItems = await fetchNavItems();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown database error";
    return (
      <main className="mx-auto w-full max-w-7xl px-6 py-8">
        <p className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          Error loading nav items: {message}
        </p>
      </main>
    );
  }
  const orderRows = navItems.map((item) => ({
    id: item.id,
    parent_id: item.parent_id,
    sort_order: item.sort_order,
  }));

  if (needsNormalization(orderRows)) {
    const normalizeError = await normalizeAllSiblingOrders();
    if (normalizeError) {
      return (
        <main className="mx-auto w-full max-w-7xl px-6 py-8">
          <p className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
            Error normalizing nav order: {normalizeError}
          </p>
        </main>
      );
    }

    try {
      navItems = await fetchNavItems();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown database error";
      return (
        <main className="mx-auto w-full max-w-7xl px-6 py-8">
          <p className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
            Error reloading normalized nav items: {message}
          </p>
        </main>
      );
    }
  }

  let pagesData: Array<{ slug: string; title: string | null; page_type: string }> = [];
  try {
    pagesData = await db
      .select({ slug: pagesTable.slug, title: pagesTable.title, page_type: pagesTable.pageType })
      .from(pagesTable)
      .orderBy(asc(pagesTable.title));
  } catch (err) {
    // Suggestions are a convenience; the editor stays usable without them.
    console.error("[admin/navigation] failed to load page href suggestions:", err);
  }

  const hrefSuggestions: Array<{ href: string; label: string; group: string }> = [];

  // Static routes
  const staticRoutes = [
    { href: "/", label: "Home (Landing)", group: "Seiten" },
    { href: "/about-me", label: "Über Mich", group: "Seiten" },
    { href: "/contact", label: "Kontakt", group: "Seiten" },
    { href: "/blog", label: "Blog", group: "Seiten" },
    { href: "/events", label: "Events", group: "Seiten" },
    { href: "/testimonials", label: "Testimonials", group: "Seiten" },
    { href: "/booking", label: "Terminbuchung", group: "Seiten" },
    { href: "/shop", label: "Shop", group: "Seiten" },
    { href: "/my-profile", label: "Mein Profil", group: "Geschützt" },
  ];
  hrefSuggestions.push(...staticRoutes);

  // Legal routes
  const legalRoutes = [
    { href: "/agb", label: "AGB", group: "Legal" },
    { href: "/impressum", label: "Impressum", group: "Legal" },
    { href: "/datenschutz", label: "Datenschutz", group: "Legal" },
  ];
  hrefSuggestions.push(...legalRoutes);

  // Page builder pages
  for (const p of pagesData) {
    const isService = p.page_type === "service";
    const href = isService ? `/services/${p.slug}` : `/${p.slug}`;
    // Skip if already covered by static routes
    if (hrefSuggestions.some((s) => s.href === href)) continue;
    hrefSuggestions.push({
      href,
      label: p.title || p.slug,
      group: isService ? "Services" : "Page Builder",
    });
  }

  async function saveNavItem(formData: FormData): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();

    const id = formData.get("id");
    const key = (formData.get("key") as string | null)?.trim() ?? "";
    const label = (formData.get("label") as string | null)?.trim() ?? "";
    const href = (formData.get("href") as string | null)?.trim() || null;
    const parentId = formData.get("parent_id");
    const sortOrder = parseSortOrderFormValue(formData.get("sort_order"));
    const opensNewTab = formData.get("opens_new_tab") === "true";
    const isActive = formData.get("is_active") !== "false";
    const badge = (formData.get("badge") as string | null)?.trim() || null;
    const iconName = (formData.get("icon_name") as string | null)?.trim() || null;
    // Per-locale label overrides arrive as label_<locale> fields. Empty values
    // are dropped so the read path falls back to the German base label.
    const labels: Record<string, string> = {};
    for (const loc of LOCALES) {
      if (loc === DEFAULT_LOCALE) continue;
      const val = (formData.get(`label_${loc}`) as string | null)?.trim();
      if (val) labels[loc] = val;
    }
    // Mega-menu teaser (German base) + per-locale overrides + image.
    const description = (formData.get("description") as string | null)?.trim() || null;
    const imageUrl = (formData.get("image_url") as string | null)?.trim() || null;
    const descriptions: Record<string, string> = {};
    for (const loc of LOCALES) {
      if (loc === DEFAULT_LOCALE) continue;
      const val = (formData.get(`description_${loc}`) as string | null)?.trim();
      if (val) descriptions[loc] = val;
    }
    const scopesRaw = formData.get("scopes") as string | null;
    const scopes = scopesRaw ? scopesRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];
    const parsedParentId = parentId && parentId !== "" ? Number(parentId) : null;

    if (!key || /\s/.test(key)) {
      return { error: "Key is required and must not contain spaces." };
    }
    if (!label) {
      return { error: "Label is required." };
    }
    if (scopes.length === 0) {
      return { error: "Bitte mindestens einen Scope wählen." };
    }
    if (parsedParentId !== null && !Number.isFinite(parsedParentId)) {
      return { error: "Ungültiger Parent." };
    }
    if (id && id !== "" && parentId && Number(parentId) === Number(id)) {
      return { error: "Ein Eintrag kann nicht sein eigener Parent sein." };
    }

    const basePayload = {
      key,
      label,
      labels,
      href,
      parentId: parsedParentId,
      opensNewTab,
      isActive,
      badge,
      iconName,
      scopes,
      description,
      descriptions,
      imageUrl,
    };

    try {
      const tempSortResult = await getGlobalTemporarySortOrder();
      if (tempSortResult.error) return { error: tempSortResult.error };
      const tempSortOrder = tempSortResult.value;
      let itemId: number;
      let previousParentId: number | null = null;

      if (id && id !== "") {
        const [existing] = await db
          .select({ id: navItemsTable.id, parentId: navItemsTable.parentId })
          .from(navItemsTable)
          .where(eq(navItemsTable.id, Number(id)))
          .limit(1);
        if (!existing) return { error: "Eintrag nicht gefunden." };
        itemId = existing.id;
        previousParentId = existing.parentId ?? null;

        const cycleResult = await hasParentCycle([{ id: itemId, parent_id: parsedParentId }]);
        if (cycleResult.error) return { error: cycleResult.error };
        if (cycleResult.hasCycle) {
          return { error: "Ungültige Struktur: Parent/Child-Zyklus erkannt." };
        }

        await db
          .update(navItemsTable)
          .set({ ...basePayload, sortOrder: tempSortOrder })
          .where(eq(navItemsTable.id, itemId));
      } else {
        const [inserted] = await db
          .insert(navItemsTable)
          .values({ ...basePayload, sortOrder: tempSortOrder })
          .returning({ id: navItemsTable.id });
        itemId = inserted.id;
      }

      const placeError = await placeItemAtIndex(parsedParentId, itemId, sortOrder);
      if (placeError) return { error: placeError };

      if (id && id !== "" && previousParentId !== parsedParentId) {
        const normalizeOldParentError = await normalizeParentOrder(previousParentId);
        if (normalizeOldParentError) return { error: normalizeOldParentError };
      }

      const normalizeAllError = await normalizeAllSiblingOrders();
      if (normalizeAllError) return { error: normalizeAllError };

      revalidateNavRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  async function toggleNavItemActive(id: number, isActive: boolean): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await db.update(navItemsTable).set({ isActive }).where(eq(navItemsTable.id, id));
      revalidateNavRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  async function deleteNavItem(id: number): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await db.delete(navItemsTable).where(eq(navItemsTable.id, id));
      const normalizeError = await normalizeAllSiblingOrders();
      if (normalizeError) return { error: normalizeError };
      revalidateNavRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  async function reorderNavItems(
    updates: NavReorderUpdate[],
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      if (updates.length === 0) return { error: null };

      const seenIds = new Set<number>();
      for (const update of updates) {
        if (seenIds.has(update.id)) {
          return { error: `Duplikates Update für Item ${update.id}.` };
        }
        seenIds.add(update.id);
        if (update.parent_id !== null && update.parent_id === update.id) {
          return { error: "Ein Eintrag kann nicht sein eigener Parent sein." };
        }
      }

      const cycleResult = await hasParentCycle(
        updates.map((u) => ({ id: u.id, parent_id: u.parent_id })),
      );
      if (cycleResult.error) return { error: cycleResult.error };
      if (cycleResult.hasCycle) {
        return { error: "Ungültige Struktur: Parent/Child-Zyklus erkannt." };
      }

      const tempSortResult = await getGlobalTemporarySortOrder();
      if (tempSortResult.error) return { error: tempSortResult.error };
      const tempBase = tempSortResult.value;

      for (const [index, update] of updates.entries()) {
        await db
          .update(navItemsTable)
          .set({ parentId: update.parent_id, sortOrder: tempBase + index })
          .where(eq(navItemsTable.id, update.id));
      }

      for (const { id: itemId, sort_order } of updates) {
        const safeSort = Number.isFinite(sort_order) ? Math.max(0, Math.trunc(sort_order)) : 0;
        await db
          .update(navItemsTable)
          .set({ sortOrder: safeSort })
          .where(eq(navItemsTable.id, itemId));
      }
      const normalizeError = await normalizeAllSiblingOrders();
      if (normalizeError) return { error: normalizeError };
      revalidateNavRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-6 py-8">
      <section className="rounded-md border border-border bg-card p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Navigation</p>
          <h1 className="mt-1 text-2xl font-semibold">Menüpunkte</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Zentrale Menüverwaltung: Einträge anlegen, per Drag &amp; Drop sortieren und den
            Menü-Positionen zuweisen. Ein Eintrag kann mehreren Positionen gleichzeitig
            zugeordnet sein — z.&nbsp;B. Navbar und Footer.
          </p>
        </div>
      </section>

      <NavigationTabs />

      <NavItemsClient
        navItems={navItems}
        hrefSuggestions={hrefSuggestions}
        saveNavItem={saveNavItem}
        toggleNavItemActive={toggleNavItemActive}
        deleteNavItem={deleteNavItem}
        reorderNavItems={reorderNavItems}
      />
    </main>
  );
}
