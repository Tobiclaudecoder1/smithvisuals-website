"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

// ---------------------------------------------------------------------------
// Globales Smooth-Scrolling mit Lenis.
//
// - Nur Mausrad/Trackpad wird geglättet; Touch scrollt nativ (syncTouch aus),
//   damit Handys ihr gewohntes Momentum behalten.
// - prefers-reduced-motion: Lenis wird gar nicht erst gestartet.
// - Scroll-Sperren: Header-Menü und Lightbox setzen `body.style.overflow =
//   "hidden"`. Ein MutationObserver hält Lenis an, solange das gilt — ohne
//   dass diese Komponenten Lenis kennen müssen. Innere Scrollbereiche
//   bekommen `data-lenis-prevent`, falls sie trotz Lenis nativ scrollen sollen.
// - Sprungmarken auf derselben Seite (z. B. /leistungen#pakete, während man
//   auf /leistungen ist) scrollen weich und respektieren `scroll-margin-top`.
//   Seitenwechsel mit Hash übernimmt der Next-Router wie gewohnt.
// ---------------------------------------------------------------------------

let instance: Lenis | null = null;

/** Aktive Lenis-Instanz oder `null` (reduced motion, Server, vor dem Mount). */
export function getLenis(): Lenis | null {
  return instance;
}

/** Weich zu einem Element/Selektor scrollen; ohne Lenis nativ. */
export function scrollToTarget(target: string | HTMLElement) {
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  if (instance) instance.scrollTo(el);
  else el.scrollIntoView({ block: "start" });
}

export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.11,
      wheelMultiplier: 1,
      // Laufendes Ausrollen abbrechen, sobald ein Link auf eine andere Seite führt.
      stopInertiaOnNavigate: true,
    });
    instance = lenis;

    // Scroll-Sperre von außen (Menü, Lightbox, Dialoge) spiegeln.
    const syncLock = () => {
      const locked = document.body.style.overflow === "hidden" || document.documentElement.style.overflow === "hidden";
      if (locked && !lenis.isStopped) lenis.stop();
      else if (!locked && lenis.isStopped) lenis.start();
    };
    const mo = new MutationObserver(syncLock);
    mo.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    syncLock();

    // Gleich-Seiten-Anker abfangen, bevor next/link sie sofort anspringt.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (!url.hash || url.origin !== window.location.origin) return;
      if (url.pathname !== window.location.pathname || url.search !== window.location.search) return;
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { duration: 1.1 });
      if (url.hash !== window.location.hash) window.history.pushState(window.history.state, "", url.hash);
    };
    document.addEventListener("click", onClick, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      mo.disconnect();
      lenis.destroy();
      instance = null;
    };
  }, []);

  // Nach jedem Seitenwechsel neu vermessen: die Seitenhöhe hat sich geändert.
  useEffect(() => {
    instance?.resize();
  }, [pathname]);

  return null;
}
