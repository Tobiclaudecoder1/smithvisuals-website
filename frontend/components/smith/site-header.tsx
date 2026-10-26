"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type SmithNavLink = { href: string; label: string };

/**
 * Fester Header: über dem Showreel transparent, nach dem ersten Scrollen mit
 * dunklem Glas. Auf dem Handy ein Vollbild-Menü mit großen Links.
 * Die Menüpunkte kommen aus der Navigation im Admin (Bereich „landing/default").
 */
export default function SmithHeader({
  items,
  whatsappHref,
  instagramHref,
  email,
}: {
  items: SmithNavLink[];
  whatsappHref: string;
  instagramHref: string;
  email: string;
}) {
  const pathname = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);

  // Menü schließt, sobald eine andere Seite geladen ist.
  if (open && openedAt !== pathname) {
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500",
          scrolled || open
            ? "border-b border-sv-line bg-sv-ink/80 backdrop-blur-xl"
            : "border-b border-transparent bg-gradient-to-b from-black/60 to-transparent",
        )}
      >
        <div className="mx-auto flex h-20 w-full max-w-[90rem] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
          <Link href="/" className="group flex items-center gap-3" aria-label="Smith Visuals, zur Startseite">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG-Logo, keine Optimierung nötig */}
            <img src="/media/marke/logo-light.svg" alt="" width={56} height={32} className="h-8 w-auto transition-transform duration-500 group-hover:scale-105" />
            <span className="font-league text-[1.65rem] uppercase leading-none tracking-[0.02em]">
              <span className="text-sv-red-bright">Smith</span> <span className="text-sv-paper">Visuals</span>
            </span>
          </Link>

          <nav aria-label="Hauptnavigation" className="hidden items-center gap-9 lg:flex">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "relative py-2 text-[0.74rem] font-semibold uppercase tracking-[0.22em] transition-colors",
                  isActive(item.href) ? "text-sv-paper" : "text-sv-paper/60 hover:text-sv-paper",
                )}
              >
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    "absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-sv-red-bright transition-opacity",
                    isActive(item.href) ? "opacity-100" : "opacity-0",
                  )}
                />
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/kontakt"
              className="hidden bg-sv-red px-5 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-sv-red-bright sm:inline-flex"
            >
              Projekt starten
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpenedAt(pathname);
                setOpen((v) => !v);
              }}
              aria-expanded={open}
              aria-controls="sv-mobile-menu"
              aria-label={open ? "Menü schließen" : "Menü öffnen"}
              className="relative flex h-11 w-11 items-center justify-center lg:hidden"
            >
              <span className={cn("absolute h-px w-6 bg-sv-paper transition-transform duration-300", open ? "rotate-45" : "-translate-y-1.5")} />
              <span className={cn("absolute h-px w-6 bg-sv-paper transition-transform duration-300", open ? "-rotate-45" : "translate-y-1.5")} />
            </button>
          </div>
        </div>
      </header>

      <div
        id="sv-mobile-menu"
        inert={!open}
        className={cn(
          "fixed inset-0 z-40 flex flex-col bg-sv-ink px-6 pt-28 pb-10 transition-[opacity,visibility] duration-500 lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav aria-label="Mobile Navigation" className="flex flex-1 flex-col justify-center">
          <ul className="space-y-2">
            {items.map((item, i) => (
              <li
                key={item.href}
                className="transition-[opacity,transform] duration-500"
                style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms", opacity: open ? 1 : 0, transform: open ? "none" : "translateY(1rem)" }}
              >
                <Link href={item.href} className="group flex items-baseline gap-4">
                  <span className="text-xs font-semibold tracking-[0.2em] text-sv-red-bright">{String(i + 1).padStart(2, "0")}</span>
                  <span className={cn("font-league text-6xl uppercase leading-[1.05]", isActive(item.href) ? "text-sv-paper" : "text-sv-paper/70 group-hover:text-sv-paper")}>
                    {item.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-sv-line pt-6 text-xs font-semibold uppercase tracking-[0.2em] text-sv-paper/70">
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="hover:text-sv-paper">WhatsApp</a>
          <a href={instagramHref} target="_blank" rel="noopener noreferrer" className="hover:text-sv-paper">Instagram</a>
          <a href={`mailto:${email}`} className="hover:text-sv-paper">{email}</a>
        </div>
      </div>
    </>
  );
}
