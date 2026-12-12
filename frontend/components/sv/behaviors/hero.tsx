"use client";

import { listeners, useBehavior } from "./use-behavior";

// Port von js/hero.js (Autoplay, Ton-Knopf, Pause außerhalb des Viewports)
// und js/hero-source.js (passende Showreel-Fassung je Bildschirmbreite).
function initHeroVideo() {
  const hero = document.getElementById("hero");
  const video = document.getElementById("hero-video") as HTMLVideoElement | null;
  if (!video) return;
  const L = listeners();
  const soundToggle = document.getElementById("hero-sound-toggle");
  const soundLabel = soundToggle?.querySelector(".hero__sound-label") ?? null;

  // Fassung wählen (Querformat; klein unter 768 px) und beim Drehen/Resize wechseln.
  const wide = video.dataset.srcWide || "";
  const small = video.dataset.srcSmall || wide;
  const mqSmall = window.matchMedia("(max-width: 767px)");
  let current = "";
  const apply = () => {
    const src = mqSmall.matches ? small : wide;
    if (!src || src === current) return;
    current = src;
    if ((video.currentSrc || "").indexOf(src) !== -1) return;
    const wasMuted = video.muted;
    video.src = src;
    video.muted = wasMuted;
    video.load();
    video.play().catch(() => {});
  };
  apply();
  L.on(mqSmall, "change", apply);

  // Autoplay stumm sicherstellen
  video.muted = true;
  video.play().catch(() => {
    const resume = () => {
      video.play().catch(() => {});
      window.removeEventListener("click", resume);
      window.removeEventListener("touchstart", resume);
    };
    window.addEventListener("click", resume, { once: true });
    window.addEventListener("touchstart", resume, { once: true });
    L.add(() => {
      window.removeEventListener("click", resume);
      window.removeEventListener("touchstart", resume);
    });
  });

  L.on(soundToggle, "click", (e: Event) => {
    e.preventDefault();
    if (!soundToggle) return;
    if (video.muted) {
      video.muted = false;
      soundToggle.classList.add("is-unmuted");
      soundToggle.setAttribute("aria-pressed", "true");
      soundToggle.setAttribute("aria-label", "Ton ausschalten");
      if (soundLabel) soundLabel.textContent = "Ton aus";
      video.play().catch(() => {});
    } else {
      video.muted = true;
      soundToggle.classList.remove("is-unmuted");
      soundToggle.setAttribute("aria-pressed", "false");
      soundToggle.setAttribute("aria-label", "Ton einschalten");
      if (soundLabel) soundLabel.textContent = "Ton an";
    }
  });

  if (hero) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (video.paused) video.play().catch(() => {});
        } else if (!video.paused) video.pause();
      });
    }, { rootMargin: "100px 0px" });
    io.observe(hero);
    L.add(() => io.disconnect());
  }
  return () => L.off();
}

// Port von js/hero-choices.js: Auswahl scrollt zu passenden Beispielen,
// hebt im Projekt-Raster die passenden Karten hervor und zeigt danach
// einmal pro Sitzung einen dezenten Hinweis zum Projektstart.
function initHeroChoices() {
  const L = listeners();
  const grid = document.querySelector<HTMLElement>(".portfolio__featured-grid");
  const bar = document.querySelector<HTMLElement>(".pf-focus");
  let nudge: HTMLElement | null = null;
  let timer: number | undefined;
  let shown = false;
  try {
    shown = sessionStorage.getItem("sv_nudge") === "1";
  } catch {}

  const focusGrid = (cat: string, label: string) => {
    if (!grid || !bar) return;
    let n = 0;
    grid.querySelectorAll<HTMLElement>(".portfolio__featured-card").forEach((card) => {
      const m = (" " + (card.getAttribute("data-cat") || "") + " ").indexOf(" " + cat + " ") !== -1;
      card.classList.toggle("is-match", m);
      if (m) n++;
      card.classList.add("is-visible");
    });
    grid.classList.add("is-focused");
    const lbl = bar.querySelector(".pf-focus__label");
    if (lbl) {
      lbl.textContent = "";
      const b = document.createElement("b");
      b.textContent = label + ":";
      lbl.append(b, " " + n + (n === 1 ? " passendes Projekt" : " passende Projekte"));
    }
    bar.hidden = false;
  };
  const clearGrid = () => {
    if (!grid || !bar) return;
    grid.classList.remove("is-focused");
    grid.querySelectorAll(".is-match").forEach((c) => c.classList.remove("is-match"));
    bar.hidden = true;
  };
  L.on(bar?.querySelector(".pf-focus__all"), "click", clearGrid);

  const buildNudge = (a: HTMLElement) => {
    const d = a.dataset;
    if (!nudge) {
      nudge = document.createElement("aside");
      nudge.className = "pnudge";
      nudge.setAttribute("role", "dialog");
      nudge.setAttribute("aria-live", "polite");
      nudge.setAttribute("aria-label", "Projekt starten");
      document.body.appendChild(nudge);
    }
    const n = nudge;
    n.textContent = "";
    const el = (tag: string, cls: string, text?: string) => {
      const e = document.createElement(tag);
      e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const x = el("button", "pnudge__x", "×");
    x.setAttribute("type", "button");
    x.setAttribute("aria-label", "Schließen");
    const actions = el("div", "pnudge__actions");
    const btn = el("a", "pnudge__btn", d.nudgeBtn || "");
    btn.setAttribute("href", "#kontakt");
    const laterBtn = el("button", "pnudge__later", "Erst weiter ansehen");
    laterBtn.setAttribute("type", "button");
    actions.append(btn, laterBtn);
    n.append(x, el("p", "pnudge__eyebrow", d.nudgeLabel || ""), el("p", "pnudge__title", d.nudgeTitle || ""), el("p", "pnudge__text", d.nudgeText || ""), actions);
    const close = () => n.classList.remove("is-in");
    [x, laterBtn, btn].forEach((b) => b.addEventListener("click", close));
    requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add("is-in")));
    shown = true;
    try {
      sessionStorage.setItem("sv_nudge", "1");
    } catch {}
  };

  let offScroll: (() => void) | null = null;
  const scheduleNudge = (a: HTMLElement, target: HTMLElement) => {
    if (shown || !a.dataset.nudgeTitle) return;
    window.clearTimeout(timer);
    offScroll?.();
    const start = Date.now();
    // Erst nach ca. 7 s Anschauen oder wenn der Bereich zur Hälfte durchgescrollt ist.
    timer = window.setTimeout(() => buildNudge(a), 7000);
    const onScroll = () => {
      if (shown) {
        offScroll?.();
        return;
      }
      const r = target.getBoundingClientRect();
      if (Date.now() - start > 2500 && r.top < -r.height * 0.45) {
        window.clearTimeout(timer);
        offScroll?.();
        buildNudge(a);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    offScroll = () => {
      window.removeEventListener("scroll", onScroll);
      offScroll = null;
    };
  };

  document.querySelectorAll<HTMLAnchorElement>(".hero-choice[data-focus]").forEach((a) => {
    L.on(a, "click", (e: Event) => {
      const cat = a.dataset.focus || "";
      const href = a.getAttribute("href") || "";
      const target = href.startsWith("#") ? document.querySelector<HTMLElement>(href) : null;
      if (!target || !cat) return;
      e.preventDefault();
      if (target.id === "portfolio") focusGrid(cat, a.dataset.nudgeLabel || "");
      else clearGrid();
      const scrollEl = target.id === "portfolio" && bar ? bar : target;
      scrollEl.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
      history.replaceState?.(null, "", "#" + target.id);
      scheduleNudge(a, target);
    });
  });

  return () => {
    L.off();
    window.clearTimeout(timer);
    offScroll?.();
    nudge?.remove();
  };
}

export default function HeroBehavior() {
  useBehavior(initHeroVideo);
  useBehavior(initHeroChoices);
  return null;
}
