import type { ReactNode } from "react";

// ---------------------------------------------------------------------------
// Section-Reihenfolge + Sichtbarkeit pro Seite, DB-getrieben.
// Gespeichert in pages.default_props:
//   widgetOrder: string[]                          — Reihenfolge der Sektionen
//   sectionVisibility: { [key]: { enabled, enabledMobile, enabledDesktop } }
// Editierbar unter /admin/seiten/<slug> (Panel „Abschnitte & Reihenfolge").
// Legacy-Fallback: enabled-Flags direkt im Gruppen-Prop (altes Home-Format).
// ---------------------------------------------------------------------------

export type SectionVisibility = {
  enabled: boolean;
  enabledMobile: boolean;
  enabledDesktop: boolean;
};

export function getSectionVisibility(
  pageProps: Record<string, unknown>,
  key: string,
): SectionVisibility {
  const svRaw = pageProps.sectionVisibility;
  const fromMap =
    svRaw && typeof svRaw === "object" && !Array.isArray(svRaw)
      ? (svRaw as Record<string, unknown>)[key]
      : undefined;

  const grpRaw = pageProps[key];
  const legacy =
    grpRaw && typeof grpRaw === "object" && !Array.isArray(grpRaw)
      ? (grpRaw as Record<string, unknown>)
      : {};

  const v = (
    fromMap && typeof fromMap === "object" && !Array.isArray(fromMap) ? fromMap : legacy
  ) as Record<string, unknown>;

  return {
    enabled: v.enabled !== false,
    enabledMobile: v.enabledMobile !== false,
    enabledDesktop: v.enabledDesktop !== false,
  };
}

/** Gespeicherte Reihenfolge, gefiltert auf bekannte Keys; fehlende hinten angehängt. */
export function orderedSectionKeys(
  pageProps: Record<string, unknown>,
  defaultOrder: string[],
): string[] {
  const stored = Array.isArray(pageProps.widgetOrder)
    ? (pageProps.widgetOrder as unknown[]).filter((k): k is string => typeof k === "string")
    : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of stored) {
    if (defaultOrder.includes(k) && !seen.has(k)) {
      out.push(k);
      seen.add(k);
    }
  }
  for (const k of defaultOrder) {
    if (!seen.has(k)) {
      out.push(k);
      seen.add(k);
    }
  }
  return out;
}

/**
 * Rendert die Sektionen einer Seite in DB-Reihenfolge und respektiert
 * Sichtbarkeits-Flags. Nur-mobil/nur-desktop via Wrapper-Div + Tailwind.
 */
export function OrderedSections({
  pageProps,
  defaultOrder,
  sections,
}: {
  pageProps: Record<string, unknown>;
  defaultOrder: string[];
  sections: Record<string, ReactNode>;
}) {
  return (
    <>
      {orderedSectionKeys(pageProps, defaultOrder).map((key) => {
        const node = sections[key];
        if (node === undefined || node === null) return null;
        const vis = getSectionVisibility(pageProps, key);
        if (!vis.enabled || (!vis.enabledMobile && !vis.enabledDesktop)) return null;
        return (
          <div
            key={key}
            id={`sec-${key}`}
            className={
              vis.enabledMobile && vis.enabledDesktop
                ? undefined
                : vis.enabledMobile
                  ? "md:hidden"
                  : "hidden md:block"
            }
          >
            {node}
          </div>
        );
      })}
    </>
  );
}
