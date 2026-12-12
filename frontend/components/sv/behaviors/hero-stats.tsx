"use client";

import { listeners, useBehavior } from "./use-behavior";

// Port von js/hero-stats.js: Zahlen zählen beim Einblenden hoch, Karten kippen zur Maus.
function initHeroStats() {
  const wrap = document.querySelector<HTMLElement>(".hero-stats");
  if (!wrap) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const L = listeners();
  const rafs: number[] = [];

  const countUp = (el: HTMLElement) => {
    const end = parseInt(el.dataset.count || "0", 10);
    if (reduce) {
      el.textContent = String(end);
      return;
    }
    let start: number | null = null;
    const dur = 1400;
    const step = (t: number) => {
      if (start === null) start = t;
      const p = Math.min(1, (t - start) / dur);
      el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) rafs.push(requestAnimationFrame(step));
    };
    el.textContent = "0";
    rafs.push(requestAnimationFrame(step));
  };
  const reveal = () => {
    if (wrap.classList.contains("is-in")) return;
    wrap.classList.add("is-in");
    wrap.querySelectorAll<HTMLElement>(".hs-count").forEach(countUp);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        reveal();
        io.disconnect();
      }
    });
  }, { threshold: 0.35 });
  io.observe(wrap);
  L.add(() => io.disconnect());
  L.add(() => rafs.forEach((r) => cancelAnimationFrame(r)));

  if (!reduce) {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    wrap.querySelectorAll<HTMLElement>(".hs-card").forEach((card) => {
      if (fine) {
        L.on(card, "pointermove", (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          card.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2) + "deg");
          card.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
          card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
          card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
        L.on(card, "pointerenter", () => card.classList.add("is-hover"));
        L.on(card, "pointerleave", () => {
          card.classList.remove("is-hover");
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      } else {
        L.on(card, "touchstart", () => {
          card.classList.add("is-hover");
          window.setTimeout(() => card.classList.remove("is-hover"), 700);
        }, { passive: true });
      }
    });
  }
  return () => L.off();
}

export default function HeroStatsBehavior() {
  useBehavior(initHeroStats);
  return null;
}
