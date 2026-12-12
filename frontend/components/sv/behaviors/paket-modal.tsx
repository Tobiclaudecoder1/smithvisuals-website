"use client";

import { listeners, useBehavior } from "./use-behavior";

// Port von js/paket-modal.js: Öffnen/Schließen, Escape, Fokus zurückgeben.
// Die Übergabe ans Kontaktformular (Thema/Paket vorauswählen) macht das
// Formular selbst über [data-select-inquiry]; hier nur schließen und springen.
function initPaketModal() {
  const modal = document.getElementById("paket-modal");
  if (!modal) return;
  const L = listeners();
  let lastFocused: Element | null = null;

  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  };
  function open() {
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.setAttribute("data-open", "");
    modal.removeAttribute("aria-hidden");
    modal.removeAttribute("inert");
    document.body.classList.add("paket-modal-open");
    modal.querySelector<HTMLElement>(".paket-modal__close")?.focus();
    document.addEventListener("keydown", onKeydown);
  }
  function close() {
    if (!modal) return;
    modal.removeAttribute("data-open");
    modal.setAttribute("aria-hidden", "true");
    modal.setAttribute("inert", "");
    document.body.classList.remove("paket-modal-open");
    document.removeEventListener("keydown", onKeydown);
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
  }

  document.querySelectorAll("[data-open-paket-modal]").forEach((btn) => L.on(btn, "click", open));
  modal.querySelectorAll("[data-modal-close]").forEach((el) => L.on(el, "click", close));
  modal.querySelectorAll<HTMLAnchorElement>(".paket-card__cta").forEach((btn) =>
    L.on(btn, "click", (e: Event) => {
      e.preventDefault();
      close();
      const kontakt = document.getElementById("kontakt");
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      kontakt?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      window.setTimeout(() => document.getElementById("kontakt-name")?.focus(), 400);
    }),
  );
  L.add(() => {
    document.removeEventListener("keydown", onKeydown);
    document.body.classList.remove("paket-modal-open");
  });
  return () => L.off();
}

export default function PaketModalBehavior() {
  useBehavior(initPaketModal);
  return null;
}
