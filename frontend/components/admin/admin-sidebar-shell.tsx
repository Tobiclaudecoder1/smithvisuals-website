"use client";

import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/brand-config";
import {
  Activity,
  AtSign,
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  Bug,
  Calendar,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock,
  Code2,
  Component,
  Cookie,
  CreditCard,
  Database,
  FileInput,
  FileText,
  FolderOpen,
  HelpCircle,
  Image,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  List,
  ListChecks,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  Palette,
  PanelBottom,
  PanelLeft,
  PanelLeftClose,
  PanelTop,
  Plug,
  Plus,
  Puzzle,
  QrCode,
  Scale,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  Tag,
  Ticket,
  Trophy,
  type LucideIcon,
  UserCheck,
  UserPlus,
  Users,
  Vote,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { LogoutButton } from "@/components/core/logout-button";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { MenuItem } from "@/components/layout/menu-data";

/* ── Icon map ─────────────────────────────────────────────────────────── */

const ICON_MAP: Record<string, LucideIcon> = {
  Activity,
  Plug,
  AtSign,
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  Bug,
  Calendar,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock,
  Code2,
  Component,
  Cookie,
  CreditCard,
  Database,
  FileInput,
  FileText,
  FolderOpen,
  HelpCircle,
  Image,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  Layers,
  Link2,
  List,
  ListChecks,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  Palette,
  PanelBottom,
  PanelLeft,
  PanelLeftClose,
  PanelTop,
  Plus,
  Puzzle,
  QrCode,
  Scale,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  Tag,
  Ticket,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Vote,
  X,
  Zap,
};

/* ── Types ────────────────────────────────────────────────────────────── */

type AdminSidebarShellProps = {
  menuItems: MenuItem[];
  children: React.ReactNode;
};

type SidebarSectionItem = {
  id: string;
  name: string;
  href: string;
  icon?: string;
};

type SidebarSection = {
  id: string;
  title: string | null;
  /** Visual group header rendered above this section */
  divider?: string;
  defaultCollapsed?: boolean;
  icon?: string;
  items: SidebarSectionItem[];
};

/* ── Constants ────────────────────────────────────────────────────────── */

const SIDEBAR_OPEN_STORAGE_KEY = "admin-sidebar:desktop-open";
const SIDEBAR_SECTION_STORAGE_KEY = "admin-sidebar:sections";

/* ── Helpers ──────────────────────────────────────────────────────────── */

const emptySubscribe = () => () => {};

/** Stable empty map used for the pre-mount (SSR) collapse state. */
const EMPTY_COLLAPSED: Record<string, boolean> = {};

/**
 * Returns false on the server and during the first client render, then true
 * after mount. Lets us derive localStorage-backed UI without a hydration
 * mismatch: SSR + first paint use defaults, stored values apply post-mount.
 */
function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function readDesktopOpen(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(SIDEBAR_OPEN_STORAGE_KEY) !== "0";
}

function sectionDefaults(sections: SidebarSection[]): Record<string, boolean> {
  const defaults: Record<string, boolean> = {};
  sections.forEach((section) => {
    if (section.title !== null) {
      defaults[section.id] = section.defaultCollapsed ?? true;
    }
  });
  return defaults;
}

function computeCollapsedSections(
  sections: SidebarSection[],
): Record<string, boolean> {
  const defaults = sectionDefaults(sections);
  if (typeof window === "undefined") return defaults;

  const raw = window.localStorage.getItem(SIDEBAR_SECTION_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const normalizedStored: Record<string, boolean> = {};
      Object.entries(parsed).forEach(([key, value]) => {
        if (typeof value === "boolean") normalizedStored[key] = value;
      });
      // Stored values override defaults, missing keys fall back to defaultCollapsed
      return { ...defaults, ...normalizedStored };
    } catch {
      // fall through to defaults
    }
  }

  return defaults;
}

function toSidebarSections(menuItems: MenuItem[]): SidebarSection[] {
  const sections: SidebarSection[] = [];

  menuItems.forEach((item) => {
    if (item.href) {
      sections.push({
        id: item.id,
        title: null,
        divider: item.divider,
        icon: item.icon,
        items: [{ id: item.id, name: item.name, href: item.href, icon: item.icon }],
      });
      return;
    }

    if (item.children?.length) {
      const items = item.children
        .filter((child): child is MenuItem & { href: string } => typeof child.href === "string")
        .map((child) => ({
          id: child.id,
          name: child.name,
          href: child.href,
          icon: child.icon,
        }));

      if (items.length > 0) {
        sections.push({
          id: item.id,
          title: item.name,
          divider: item.divider,
          // Admin sections with children start collapsed by default
          defaultCollapsed: item.defaultCollapsed ?? true,
          icon: item.icon,
          items,
        });
      }
    }
  });

  return sections;
}

function isActivePath(pathname: string, href: string, allHrefs: string[]) {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  if (pathname === href) return true;
  if (!pathname.startsWith(`${href}/`)) return false;
  // Don't match parent if a more specific sibling also matches
  return !allHrefs.some(
    (sibling) =>
      sibling !== href &&
      sibling.startsWith(`${href}/`) &&
      (pathname === sibling || pathname.startsWith(`${sibling}/`)),
  );
}

/* ── SidebarLinks ─────────────────────────────────────────────────────── */

function SidebarLinks({
  sections,
  pathname,
  allHrefs,
  collapsedSections,
  onToggleSection,
  onNavigate,
}: {
  sections: SidebarSection[];
  pathname: string;
  allHrefs: string[];
  collapsedSections: Record<string, boolean>;
  onToggleSection: (id: string) => void;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-0.5 px-2 py-3">
      {sections.map((section) => {
        const isCollapsed = collapsedSections[section.id] ?? false;
        const sectionHasActiveChild = section.items.some((item) =>
          isActivePath(pathname, item.href, allHrefs),
        );

        return (
          <div key={section.id}>
            {/* Divider group header */}
            {section.divider ? (
              <div className="mb-1 mt-6 px-2.5 first:mt-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/50">
                  {section.divider}
                </p>
              </div>
            ) : null}

            {/* Direct link (no children) */}
            {section.title === null ? (
              section.items.map((item) => {
                const Icon = item.icon ? ICON_MAP[item.icon] : null;
                const active = isActivePath(pathname, item.href, allHrefs);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center gap-2.5 border-l-2 px-2.5 py-2 text-sm transition-colors",
                      active
                        ? "border-accent bg-primary font-medium text-primary-foreground"
                        : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })
            ) : (
              /* Section with children */
              <div>
                {(() => {
                  const Icon = section.icon ? ICON_MAP[section.icon] : null;
                  return (
                    <button
                      type="button"
                      className={cn(
                        "group flex w-full items-center gap-2.5 border-l-2 border-transparent px-2.5 py-2 text-sm transition-colors",
                        sectionHasActiveChild
                          ? "font-medium text-foreground"
                          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                      )}
                      onClick={() => onToggleSection(section.id)}
                    >
                      {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
                      <span className="flex-1 truncate text-left">{section.title}</span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-transform",
                          isCollapsed && "-rotate-90",
                        )}
                      />
                    </button>
                  );
                })()}

                {!isCollapsed ? (
                  <div className="ml-3.5 space-y-0.5 border-l border-border/60 pl-2">
                    {section.items.map((item) => {
                      const Icon = item.icon ? ICON_MAP[item.icon] : null;
                      const active = isActivePath(pathname, item.href, allHrefs);
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={onNavigate}
                          className={cn(
                            "-ml-[9px] flex items-center gap-2 border-l-2 pl-[7px] pr-2 py-1.5 text-sm transition-colors",
                            active
                              ? "border-accent font-medium text-foreground"
                              : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                          )}
                        >
                          {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" /> : null}
                          <span className="truncate">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

/* ── Sidebar inner layout ─────────────────────────────────────────────── */

function SidebarContent({
  sections,
  pathname,
  allHrefs,
  collapsedSections,
  onToggleSection,
  onClose,
  onNavigate,
  showCloseButton,
}: {
  sections: SidebarSection[];
  pathname: string;
  allHrefs: string[];
  collapsedSections: Record<string, boolean>;
  onToggleSection: (id: string) => void;
  onClose: () => void;
  onNavigate?: () => void;
  showCloseButton?: boolean;
}) {
  return (
    <div className="flex h-full flex-col">
      {showCloseButton ? (
        <div className="flex h-10 shrink-0 items-center justify-end border-b border-border px-2">
          <button
            type="button"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            onClick={onClose}
            aria-label="Sidebar ausblenden"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Scrollable nav */}
      <div className="flex-1 overflow-y-auto">
        <SidebarLinks
          sections={sections}
          pathname={pathname}
          allHrefs={allHrefs}
          collapsedSections={collapsedSections}
          onToggleSection={onToggleSection}
          onNavigate={onNavigate}
        />
      </div>

      {/* Bottom footer */}
      <div className="shrink-0 border-t border-border p-3">
        <Link
          href="/admin/docs"
          className="flex items-center gap-2 px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <HelpCircle className="h-3.5 w-3.5 shrink-0" />
          Dokumentation
        </Link>
      </div>
    </div>
  );
}

/* ── Main export ──────────────────────────────────────────────────────── */

export default function AdminSidebarShell({
  menuItems,
  children,
}: AdminSidebarShellProps) {
  const pathname = usePathname();
  const sections = useMemo(() => toSidebarSections(menuItems), [menuItems]);
  const allHrefs = useMemo(
    () => sections.flatMap((s) => s.items.map((i) => i.href)),
    [sections],
  );

  // Lazy-init from localStorage; `mounted` (below) keeps SSR/first render on the
  // defaults so client hydration matches the server output.
  const [desktopOpen, setDesktopOpen] = useState(readDesktopOpen);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(
    () => computeCollapsedSections(sections),
  );
  // reason: SSR + first client render use defaults; localStorage-derived values
  // are only applied after mount to avoid a hydration mismatch.
  const mounted = useMounted();

  // Re-merge stored section state whenever the section set changes (post-mount).
  // The mount run is already covered by the lazy initializer above, so this only
  // reacts to genuine `sections` changes and never fires on mount.
  const prevSectionsRef = useRef(sections);
  useEffect(() => {
    if (prevSectionsRef.current === sections) return;
    prevSectionsRef.current = sections;
    setCollapsedSections(computeCollapsedSections(sections));
  }, [sections]);

  // Persist sidebar open state
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(SIDEBAR_OPEN_STORAGE_KEY, desktopOpen ? "1" : "0");
  }, [desktopOpen]);

  // Persist section collapse state
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      SIDEBAR_SECTION_STORAGE_KEY,
      JSON.stringify(collapsedSections),
    );
  }, [collapsedSections]);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    if (!mobileOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [mobileOpen]);

  const toggleSection = (id: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Render the original SSR defaults until mounted so the markup matches the
  // server output (desktop open; no section overrides -> all expanded).
  const displayDesktopOpen = mounted ? desktopOpen : true;
  const displayCollapsedSections = mounted
    ? collapsedSections
    : EMPTY_COLLAPSED;

  return (
    <div className="relative min-h-screen">
      {/* Single sticky header — brand, sidebar toggle and account actions.
          One bar only: a second sticky strip used to hide behind this one. */}
      <header className="sticky top-0 z-40 flex h-12 items-center gap-3 border-b border-border bg-background px-3">
        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
          onClick={() => setMobileOpen(true)}
          aria-label="Menü öffnen"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {!displayDesktopOpen ? (
          <button
            type="button"
            className="hidden h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:inline-flex"
            onClick={() => setDesktopOpen(true)}
            aria-label="Sidebar einblenden"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        ) : null}

        <Link href="/admin" className="flex items-baseline gap-2" aria-label={`${SITE_NAME} Admin`}>
          <span className="text-sm font-extrabold tracking-tight text-primary">{SITE_NAME}</span>
          <span className="hidden font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-accent sm:inline">
            Admin
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Website ansehen&nbsp;↗
          </Link>
          <LogoutButton />
        </div>
      </header>

      {/* Body */}
      <div className="mx-auto flex w-full max-w-[1800px] items-start">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            "sticky top-12 hidden h-[calc(100vh-3rem)] shrink-0 border-r border-border bg-card/40 md:block",
            displayDesktopOpen ? "w-64" : "w-0 overflow-hidden border-r-0",
          )}
        >
          <div className={cn("h-full", displayDesktopOpen ? "opacity-100" : "opacity-0 pointer-events-none")}>
            <SidebarContent
              sections={sections}
              pathname={pathname}
              allHrefs={allHrefs}
              collapsedSections={displayCollapsedSections}
              onToggleSection={toggleSection}
              onClose={() => setDesktopOpen(false)}
              showCloseButton
            />
          </div>
        </aside>

        {/* Page content */}
        <div className="min-w-0 flex-1">{children}</div>
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 top-12 z-50 bg-black/45 md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-[88vw] max-w-sm border-r border-border bg-background shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Mobile close button in header */}
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary">
                  <LayoutDashboard className="h-3.5 w-3.5 text-primary-foreground" />
                </div>
                <span className="text-sm font-semibold tracking-tight">Admin</span>
              </div>
              <button
                type="button"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                onClick={() => setMobileOpen(false)}
                aria-label="Seitenleiste schließen"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex h-[calc(100%-3rem)] flex-col">
              <div className="flex-1 overflow-y-auto">
                <SidebarLinks
                  sections={sections}
                  pathname={pathname}
                  allHrefs={allHrefs}
                  collapsedSections={displayCollapsedSections}
                  onToggleSection={toggleSection}
                  onNavigate={() => setMobileOpen(false)}
                />
              </div>
              <div className="shrink-0 border-t border-border p-3">
                <Link
                  href="/admin/docs"
                  className="flex items-center gap-2 px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                  Dokumentation
                </Link>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
