"use client";

import { useBehavior } from "./use-behavior";

// Port von js/preloader.js: Icon rückt nach links, „SMITH VISUALS…“ tippt sich
// ein, dann blendet der Preloader aus. Danach `preloader:hidden`, auf das der
// Scroll-Reveal wartet. Das Element bleibt im DOM (React-Knoten), wird nur
// ausgeblendet.
function initPreloader() {
  const preloader = document.getElementById("preloader");
  if (!preloader) return;
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
  const signal = () => window.dispatchEvent(new CustomEvent("preloader:hidden"));
  const hide = () => {
    preloader.style.display = "none";
  };

  // Schon gezeigt (Klasse vom Inline-Skript) oder erneuter Mount: sofort freigeben.
  // Per Timeout, damit der Reveal-Listener (späterer Effekt) schon hängt.
  if (document.documentElement.classList.contains("sv-preloaded") || preloader.dataset.done === "1") {
    hide();
    later(signal, 0);
    return () => timers.forEach((t) => clearTimeout(t));
  }

  const icon = preloader.querySelector(".preloader__icon");
  const smithEl = document.getElementById("preloader-smith");
  const visualsEl = document.getElementById("preloader-visuals");
  const dotsEl = document.getElementById("preloader-dots");
  if (!icon || !smithEl || !visualsEl || !dotsEl) {
    hide();
    later(signal, 0);
    return () => timers.forEach((t) => clearTimeout(t));
  }

  const smithText = "SMITH ";
  const visualsText = "VISUALS";
  let smithIndex = 0;
  let visualsIndex = 0;
  let dotsCount = 0;
  let dotsCycle = 0;
  const TYPE_SPEED = 30;
  const DOTS_SPEED = 80;
  const DOTS_CYCLES = 2;
  const DOTS_CYCLE_PAUSE = 80;
  const HOLD_END = 150;
  const FADE_OUT_MS = 350;

  const finish = () =>
    later(() => {
      preloader.classList.add("is-hidden");
      preloader.dataset.done = "1";
      document.documentElement.classList.add("sv-preloaded");
      signal();
      later(hide, FADE_OUT_MS);
    }, HOLD_END);

  const typeDots = () => {
    if (dotsCount < 3) {
      dotsEl.textContent += ".";
      dotsCount++;
      later(typeDots, DOTS_SPEED);
    } else {
      dotsCycle++;
      if (dotsCycle < DOTS_CYCLES) {
        later(() => {
          dotsEl.textContent = "";
          dotsCount = 0;
          typeDots();
        }, DOTS_CYCLE_PAUSE);
      } else finish();
    }
  };
  const typeVisuals = () => {
    if (visualsIndex < visualsText.length) {
      visualsEl.textContent += visualsText.charAt(visualsIndex++);
      later(typeVisuals, TYPE_SPEED);
    } else typeDots();
  };
  const typeSmith = () => {
    if (smithIndex < smithText.length) {
      smithEl.textContent += smithText.charAt(smithIndex++);
      later(typeSmith, TYPE_SPEED);
    } else typeVisuals();
  };

  later(() => {
    icon.classList.add("is-moved");
    later(typeSmith, 350);
  }, 100);

  return () => {
    timers.forEach((t) => clearTimeout(t));
    // Abbruch mitten in der Sequenz (z. B. StrictMode-Doppellauf): zurücksetzen,
    // der nächste Lauf beginnt von vorn.
    if (preloader.dataset.done !== "1") {
      icon.classList.remove("is-moved");
      smithEl.textContent = "";
      visualsEl.textContent = "";
      dotsEl.textContent = "";
    }
  };
}

export default function PreloaderBehavior() {
  useBehavior(initPreloader);
  return null;
}
