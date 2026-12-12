"use client";

import { listeners, useBehavior } from "./use-behavior";

// Port von js/nav.js: Einblenden über der Hero-Bühne, Scroll-Zustand,
// Scrollspy (roter Balken unter dem aktiven Link), mobiles Menü.
function initNav() {
  const nav = document.getElementById("site-nav");
  const toggle = document.getElementById("nav-toggle");
  const mobile = document.getElementById("nav-mobile");
  const scrim = document.getElementById("nav-scrim");
  if (!nav || !toggle || !mobile || !scrim) return;
  const L = listeners();
  const hero = document.getElementById("hero");

  if (hero) {
    document.body.classList.add("has-hero");
    L.add(() => document.body.classList.remove("has-hero"));
  }

  let ticking = false;
  const update = () => {
    nav.classList.toggle("is-scrolled", window.scrollY > 8);
    if (hero) nav.classList.toggle("is-visible", window.scrollY > 80);
    ticking = false;
  };
  L.on(window, "scroll", () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });
  update();

  const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px"));
  ro.observe(nav);
  L.add(() => ro.disconnect());

  // Scrollspy: Links zeigen auf /#id; aktiv nur auf der Seite, die die id trägt.
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".nav__link, .nav__drawer-link"));
  const idOf = (a: HTMLAnchorElement) => {
    const href = a.getAttribute("href") || "";
    const i = href.indexOf("#");
    if (i === -1) return "";
    const path = href.slice(0, i) || window.location.pathname;
    return path === window.location.pathname ? href.slice(i + 1) : "";
  };
  const ids = Array.from(new Set(links.map(idOf).filter(Boolean)));
  const sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
  const setActive = (id: string) => {
    links.forEach((a) => {
      const on = idOf(a) === id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };
  // Unterseiten: Link auf den aktuellen Pfad (z. B. /events) markieren.
  links.forEach((a) => {
    if (a.getAttribute("href") === window.location.pathname) {
      a.classList.add("is-active");
      a.setAttribute("aria-current", "page");
    }
  });
  if (sections.length) {
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (!visible.length) return;
      visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      setActive(visible[0].target.id);
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    sections.forEach((s) => io.observe(s));
    L.add(() => io.disconnect());
  }

  // Mobiles Menü
  const open = () => {
    mobile.removeAttribute("inert");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Menü schließen");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => requestAnimationFrame(() => (mobile.dataset.state = "open")));
  };
  const close = (returnFocus: boolean) => {
    mobile.dataset.state = "closed";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Menü öffnen");
    document.body.style.overflow = "";
    window.setTimeout(() => {
      if (mobile.dataset.state === "closed") mobile.setAttribute("inert", "");
    }, 400);
    if (returnFocus) toggle.focus();
  };
  L.on(toggle, "click", () => (toggle.getAttribute("aria-expanded") === "true" ? close(false) : open()));
  L.on(scrim, "click", () => close(true));
  L.on(document, "keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") close(true);
  });
  mobile.querySelectorAll("a[href]").forEach((a) => L.on(a, "click", () => close(false)));
  L.add(() => {
    document.body.style.overflow = "";
  });

  return () => L.off();
}

export default function NavBehavior() {
  useBehavior(initNav);
  return null;
}
