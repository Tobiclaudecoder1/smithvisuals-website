"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import InfoRail from "@/components/layout/info-rail";
import type { InfoRailConfig } from "@/lib/header/types";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { CreditedImage } from "@/components/media/credited-image";
import { SITE_NAME } from "@/lib/brand-config";

export type NavLink = {
  href: string;
  label: string;
  children?: NavLink[];
  description?: string;
  imageUrl?: string;
};

const DEFAULT_NAV: NavLink[] = [
  { href: "/#person", label: "Zur Person" },
  { href: "/#schwerpunkte", label: "Schwerpunkte" },
  { href: "/#aktuelles", label: "Aktuelles" },
  { href: "/events", label: "Termine" },
  { href: "/#kontakt", label: "Kontakt" },
];

function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className={`h-3 w-3 ${className}`}
    >
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SiteHeader({
  items,
  infoRail,
  locale = "de",
}: {
  items?: NavLink[];
  infoRail?: InfoRailConfig;
  locale?: Locale;
}) {
  const NAV = items && items.length > 0 ? items : DEFAULT_NAV;
  const t = getDictionary(locale).siteHeader;
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [activeMega, setActiveMega] = useState<string | null>(null);
  const closeMenu = () => {
    setOpen(false);
    setOpenGroup(null);
  };
  const showInfoRail =
    !!infoRail?.enabled &&
    infoRail.items.length + (infoRail.countdown.enabled ? 1 : 0) > 0;

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setScrolled(window.scrollY > 8);
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // a11y: close the mobile drawer with the Escape key (WCAG 2.1.2 / dialog
  // convention). Only active while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-300 ${
        scrolled
          ? "bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75"
          : "bg-background"
      }`}
    >
      {showInfoRail && infoRail && <InfoRail config={infoRail} locale={locale} />}
      <div className="h-[3px] w-full bg-accent" />
      <div
        className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
        onMouseLeave={() => setActiveMega(null)}
      >
        <Link href="/" className="group flex items-center gap-2.5" onClick={() => setOpen(false)} aria-label={t.logoAria}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-extrabold text-accent-foreground sm:h-10 sm:w-10">
            {SITE_NAME.slice(0, 1).toUpperCase()}
          </span>
          <span className="flex flex-col leading-none">
            <span className="whitespace-nowrap text-base font-extrabold tracking-tight text-primary sm:text-lg">
              {SITE_NAME}
            </span>
            <span className="mt-1 whitespace-nowrap font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-accent-ink sm:text-[10px]">
              {t.logoSubtitle}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {NAV.map((item) =>
            item.children && item.children.length > 0 ? (
              <button
                key={item.label}
                type="button"
                aria-haspopup="true"
                aria-expanded={activeMega === item.label}
                onMouseEnter={() => setActiveMega(item.label)}
                onFocus={() => setActiveMega(item.label)}
                onClick={() => setActiveMega((g) => (g === item.label ? null : item.label))}
                className={`inline-flex items-center gap-1 text-sm font-medium transition-colors ${
                  activeMega === item.label ? "text-primary" : "text-foreground/80 hover:text-primary"
                }`}
              >
                {item.label}
                <Chevron
                  className={`transition-transform duration-200 ${activeMega === item.label ? "rotate-180" : ""}`}
                />
              </button>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                onMouseEnter={() => setActiveMega(null)}
                className="relative text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
              >
                {item.label}
              </Link>
            ),
          )}
          <div className="flex items-center" onMouseEnter={() => setActiveMega(null)}>
            <LanguageSwitcher current={locale} />
          </div>
        </nav>

        {(() => {
          const active = NAV.find(
            (i) => i.label === activeMega && i.children && i.children.length > 0,
          );
          if (!active) return null;
          const kids = active.children!;
          const tileHref = active.href && active.href !== "#" ? active.href : kids[0]?.href ?? "#";
          return (
            <div className="absolute left-0 right-0 top-full z-50 hidden px-4 md:block sm:px-6">
              <div className="overflow-hidden rounded-b-xl border border-t-0 border-border bg-background shadow-2xl transition duration-200 ease-out starting:-translate-y-1.5 starting:opacity-0 motion-reduce:transition-none">
                <div className="grid grid-cols-[16rem_1fr]">
                  <Link
                    href={tileHref}
                    onClick={() => setActiveMega(null)}
                    className="group relative flex min-h-[14rem] flex-col justify-end overflow-hidden p-5 text-primary-foreground"
                  >
                    {active.imageUrl ? (
                      <>
                        <CreditedImage
                          src={active.imageUrl}
                          alt=""
                          fill
                          sizes="16rem"
                          wrapperClassName="absolute inset-0"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary via-primary/75 to-primary/15" />
                      </>
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-accent via-primary to-primary" />
                    )}
                    <div className="relative">
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent-ink">
                        {active.label}
                      </p>
                      {active.description ? (
                        <p className="mt-1.5 text-sm font-semibold leading-snug">{active.description}</p>
                      ) : null}
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent-ink">
                        Mehr <Chevron className="-rotate-90" />
                      </span>
                    </div>
                  </Link>

                  <div
                    className={`grid gap-1 p-4 ${kids.length > 4 ? "grid-cols-2" : "grid-cols-1"}`}
                  >
                    {kids.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setActiveMega(null)}
                        className="group/item rounded-lg px-3 py-2.5 transition-colors hover:bg-secondary"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground transition-colors group-hover/item:text-primary">
                            {child.label}
                          </span>
                          <Chevron className="-rotate-90 text-accent-ink opacity-0 transition-opacity group-hover/item:opacity-100" />
                        </span>
                        {child.description ? (
                          <span className="mt-0.5 block text-xs leading-snug text-foreground/55">
                            {child.description}
                          </span>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        <button
          type="button"
          aria-label={open ? t.closeMenu : t.openMenu}
          aria-expanded={open}
          onClick={() => {
            setOpen((v) => !v);
            setOpenGroup(null);
          }}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-primary md:hidden"
        >
          <span className="relative block h-4 w-5">
            <span
              className={`absolute left-0 top-0 h-0.5 w-5 bg-current transition-transform duration-200 ease-out motion-reduce:transition-none ${open ? "translate-y-[7px] rotate-45" : ""}`}
            />
            <span
              className={`absolute left-0 top-[7px] h-0.5 w-5 bg-current transition-opacity duration-200 ease-out ${open ? "opacity-0" : ""}`}
            />
            <span
              className={`absolute left-0 bottom-0 h-0.5 w-5 bg-current transition-transform duration-200 ease-out motion-reduce:transition-none ${open ? "-translate-y-[7px] -rotate-45" : ""}`}
            />
          </span>
        </button>
      </div>

      <div className="h-[3px] w-full bg-border/30">
        <div
          className="h-full origin-left bg-gradient-to-r from-accent to-primary transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${progress})` }}
          aria-hidden
        />
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none md:hidden ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
        <nav
          className="flex max-h-[88svh] flex-col border-t border-border bg-background"
          aria-hidden={!open}
        >
          <div className="flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 py-3">
            {NAV.map((item) => {
              const hasChildren = !!item.children && item.children.length > 0;
              if (!hasChildren) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    tabIndex={open ? 0 : -1}
                    className="flex items-center justify-between rounded-xl border border-border/60 bg-card px-4 py-3.5 text-base font-semibold text-foreground transition-colors active:bg-secondary"
                  >
                    {item.label}
                    <Chevron className="-rotate-90 text-accent-ink" />
                  </Link>
                );
              }
              const groupOpen = openGroup === item.label;
              return (
                <div
                  key={item.label}
                  className="overflow-hidden rounded-xl border border-border/60 bg-card"
                >
                  <button
                    type="button"
                    onClick={() => setOpenGroup((g) => (g === item.label ? null : item.label))}
                    aria-expanded={groupOpen}
                    tabIndex={open ? 0 : -1}
                    className="flex w-full items-center gap-3 px-3 py-3 text-left"
                  >
                    {item.imageUrl ? (
                      <CreditedImage
                        src={item.imageUrl}
                        alt=""
                        fill
                        sizes="44px"
                        creditMode="hidden"
                        wrapperClassName="h-11 w-11 shrink-0 rounded-lg"
                        className="object-cover"
                      />
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-accent to-primary text-base font-bold text-white">
                        {item.label.charAt(0)}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold text-primary">{item.label}</span>
                      {item.description ? (
                        <span className="mt-0.5 block truncate text-xs text-foreground/50">
                          {item.description}
                        </span>
                      ) : null}
                    </span>
                    <Chevron
                      className={`shrink-0 transition-transform duration-200 ${groupOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${
                      groupOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="space-y-0.5 px-3 pb-3">
                        {item.children!.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={closeMenu}
                            tabIndex={open && groupOpen ? 0 : -1}
                            className="block rounded-lg border-l-2 border-accent/30 py-2 pl-3 transition-colors active:bg-secondary"
                          >
                            <span className="block text-[15px] font-medium text-foreground/85">
                              {child.label}
                            </span>
                            {child.description ? (
                              <span className="mt-0.5 block text-xs leading-snug text-foreground/45">
                                {child.description}
                              </span>
                            ) : null}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-3 border-t border-border bg-background/95 px-4 py-3">
            <div className="flex items-center justify-end gap-3">
              <LanguageSwitcher current={locale} dropUp />
            </div>
          </div>
        </nav>
        </div>
      </div>
    </header>
  );
}
