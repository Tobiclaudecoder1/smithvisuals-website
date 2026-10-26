"use server";

import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { navItems } from "@/lib/db/schema/nav";
import { revalidateNav } from "@/lib/nav/nav-store";

// ---------------------------------------------------------------------------
// Server Actions für den Navbar-/Footer-Live-Edit (Admin-Bar auf öffentlichen
// Seiten). Vereinfachtes Modell: Label/Href/Aktiv/Reihenfolge der nav_items.
// Vollverwaltung (Scopes, Mega-Menü, i18n) bleibt /admin/navigation.
// ---------------------------------------------------------------------------

export type ChromeNavRow = {
  id: number;
  key: string;
  label: string;
  href: string;
  is_active: boolean;
  sort_order: number;
  parent_id: number | null;
  children?: ChromeNavRow[];
};

type DbRow = {
  id: number;
  key: string;
  label: string;
  href: string | null;
  is_active: boolean;
  sort_order: number;
  parent_id: number | null;
  scopes: string[];
};

function buildTree(rows: DbRow[]): ChromeNavRow[] {
  const map = new Map<number, ChromeNavRow>();
  for (const r of rows) {
    map.set(r.id, {
      id: r.id,
      key: r.key,
      label: r.label,
      href: r.href ?? "",
      is_active: r.is_active,
      sort_order: r.sort_order,
      parent_id: r.parent_id,
    });
  }
  const roots: ChromeNavRow[] = [];
  for (const r of rows) {
    const item = map.get(r.id)!;
    const parent = r.parent_id !== null ? map.get(r.parent_id) : undefined;
    if (parent) {
      (parent.children ??= []).push(item);
    } else {
      roots.push(item);
    }
  }
  return roots;
}

export async function listChromeNav(): Promise<{
  navbar: ChromeNavRow[];
  footerMain: ChromeNavRow[];
  footerLegal: ChromeNavRow[];
} | null> {
  if (!(await requireAdminApiAuth())) return null;

  const rows: DbRow[] = await db
    .select({
      id: navItems.id,
      key: navItems.key,
      label: navItems.label,
      href: navItems.href,
      is_active: navItems.isActive,
      sort_order: navItems.sortOrder,
      parent_id: navItems.parentId,
      scopes: navItems.scopes,
    })
    .from(navItems)
    .orderBy(asc(navItems.sortOrder));

  const inScope = (r: DbRow, scopes: string[]) =>
    Array.isArray(r.scopes) && r.scopes.some((s) => scopes.includes(s));

  // Kinder gehören zum Baum ihres Parents, auch wenn ihr Scope-Array abweicht.
  const byScopes = (scopes: string[]) => {
    const direct = rows.filter((r) => inScope(r, scopes));
    const ids = new Set(direct.map((r) => r.id));
    const withKids = [
      ...direct,
      ...rows.filter((r) => r.parent_id !== null && ids.has(r.parent_id) && !ids.has(r.id)),
    ];
    return buildTree(withKids);
  };

  return {
    navbar: byScopes(["landing", "default"]),
    footerMain: byScopes(["footer_main"]),
    footerLegal: byScopes(["footer"]),
  };
}

export type ChromeNavUpdate = {
  id: number;
  label: string;
  href: string;
  is_active: boolean;
  sort_order: number;
};

export async function saveChromeNav(
  updates: ChromeNavUpdate[],
): Promise<{ error: string | null }> {
  if (!(await requireAdminApiAuth())) return { error: "Nicht autorisiert." };
  if (updates.length === 0) return { error: null };

  try {
    for (const u of updates) {
      await db
        .update(navItems)
        .set({
          label: u.label.trim(),
          href: u.href.trim() || null,
          isActive: u.is_active,
          sortOrder: u.sort_order,
        })
        .where(eq(navItems.id, u.id));
    }
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unknown database error" };
  }

  await revalidateNav();
  await revalidateNav("footer");
  await revalidateNav("footer_main");
  await revalidateNav("default");
  return { error: null };
}
