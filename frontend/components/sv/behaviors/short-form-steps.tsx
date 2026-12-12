"use client";

import { listeners, useBehavior } from "./use-behavior";

// Port von js/sf-steps.js: Drei Schritte schalten die Bühne um (Skript, Drehtag,
// fertige Videos). Läuft automatisch, sobald sichtbar; Klick/Hover springt direkt.
function initShortFormSteps() {
  const root = document.querySelector<HTMLElement>(".short-form__split");
  const stage = document.querySelector<HTMLElement>(".sf-stage");
  if (!root || !stage) return;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>(".short-form__step-btn"));
  const scenes = Array.from(stage.querySelectorAll<HTMLElement>(".sf-scene"));
  if (!tabs.length || tabs.length !== scenes.length) return;
  const L = listeners();

  const DUR = 6000;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = 0;
  let timer: number | undefined;
  let started = 0;
  let remaining = DUR;
  let visible = false;
  let hovering = false;
  root.style.setProperty("--sf-dur", DUR / 1000 + "s");
  if (!reduce) root.classList.add("sf-autoplay");

  // Szene 2: Timecode und Videozähler
  const tcEl = stage.querySelector<HTMLElement>("[data-tc]");
  const countEl = stage.querySelector<HTMLElement>("[data-count]");
  let raf: number | null = null;
  let tcStart = 0;
  let count = 12;
  let countTimer: number | undefined;
  const pad = (n: number) => (n < 10 ? "0" : "") + n;
  const tick = (t: number) => {
    if (!tcStart) tcStart = t;
    const ms = 14 * 60000 + 23000 + (t - tcStart);
    const f = Math.floor((ms % 1000) / 40);
    const s = Math.floor(ms / 1000);
    if (tcEl) tcEl.textContent = "00:" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60) + ":" + pad(f);
    raf = requestAnimationFrame(tick);
  };
  const stopShoot = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    window.clearInterval(countTimer);
    countTimer = undefined;
  };
  const startShoot = () => {
    stopShoot();
    count = 12;
    if (countEl) countEl.textContent = String(count);
    if (reduce) return;
    if (tcEl) {
      tcStart = 0;
      raf = requestAnimationFrame(tick);
    }
    if (countEl) {
      countTimer = window.setInterval(() => {
        if (count >= 40) return;
        count++;
        countEl.textContent = String(count);
        countEl.classList.remove("is-tick");
        void countEl.offsetWidth;
        countEl.classList.add("is-tick");
      }, 1400);
    }
  };

  // Szene 3: Videos gehen nacheinander live
  const calItems = Array.from(stage.querySelectorAll<HTMLElement>(".sf-cal__item"));
  const liveEl = stage.querySelector<HTMLElement>("[data-live]");
  const toast = stage.querySelector<HTMLElement>(".sf-toast");
  let postTimer: number | undefined;
  const stopPost = () => {
    window.clearInterval(postTimer);
    postTimer = undefined;
    calItems.forEach((it) => it.classList.remove("is-live"));
    if (liveEl) liveEl.textContent = "0";
    toast?.classList.remove("is-on");
  };
  const startPost = () => {
    stopPost();
    let n = 0;
    if (reduce) {
      calItems.forEach((it) => it.classList.add("is-live"));
      if (liveEl) liveEl.textContent = String(calItems.length);
      toast?.classList.add("is-on");
      return;
    }
    postTimer = window.setInterval(() => {
      if (n >= calItems.length) {
        window.clearInterval(postTimer);
        postTimer = undefined;
        return;
      }
      calItems[n].classList.add("is-live");
      n++;
      if (liveEl) liveEl.textContent = String(n);
      if (n === 2) toast?.classList.add("is-on");
    }, 520);
  };

  const schedule = () => {
    window.clearTimeout(timer);
    if (reduce || !visible || hovering) return;
    started = Date.now();
    timer = window.setTimeout(() => show(current + 1), remaining);
  };
  const show = (i: number, focus?: boolean) => {
    current = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => {
      const on = k === current;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      const bar = t.querySelector<HTMLElement>(".short-form__step-bar i");
      if (bar && on) {
        bar.style.animation = "none";
        void bar.offsetWidth;
        bar.style.animation = "";
      }
    });
    scenes.forEach((s, k) => s.classList.toggle("is-active", k === current));
    stage.setAttribute("data-scene", String(current));
    if (current === 1) startShoot();
    else stopShoot();
    if (current === 2) startPost();
    else stopPost();
    if (focus) tabs[current].focus();
    remaining = DUR;
    schedule();
  };
  const pause = () => {
    if (reduce) return;
    window.clearTimeout(timer);
    remaining = Math.max(400, remaining - (Date.now() - started));
    root.classList.add("sf-paused");
  };
  const resume = () => {
    root.classList.remove("sf-paused");
    schedule();
  };

  tabs.forEach((t, k) => {
    L.on(t, "click", () => show(k));
    L.on(t, "mouseenter", () => {
      if (k !== current) show(k);
    });
    L.on(t, "keydown", (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        show(current + 1, true);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        show(current - 1, true);
      } else if (e.key === "Home") {
        e.preventDefault();
        show(0, true);
      } else if (e.key === "End") {
        e.preventDefault();
        show(tabs.length - 1, true);
      }
    });
  });

  if (window.matchMedia("(hover: hover)").matches) {
    L.on(root, "mouseenter", () => {
      hovering = true;
      pause();
    });
    L.on(root, "mouseleave", () => {
      hovering = false;
      resume();
    });
  }

  const io = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) {
      remaining = DUR;
      root.classList.remove("sf-paused");
      show(current);
    } else {
      window.clearTimeout(timer);
      stopShoot();
      stopPost();
    }
  }, { threshold: 0.35 });
  io.observe(root);

  return () => {
    L.off();
    io.disconnect();
    window.clearTimeout(timer);
    stopShoot();
    stopPost();
    root.classList.remove("sf-autoplay", "sf-paused");
  };
}

export default function ShortFormStepsBehavior() {
  useBehavior(initShortFormSteps);
  return null;
}
