"use client";

import { listeners, useBehavior } from "./use-behavior";

// Port von js/clients-marquee.js: Laufband bremst beim Hover weich ab statt hart zu stoppen.
function initClientsMarquee() {
  const m = document.querySelector<HTMLElement>(".clients__marquee");
  if (!m) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tracks = Array.from(m.querySelectorAll<HTMLElement>(".clients__track"));
  if (!tracks.length) return;
  const L = listeners();
  m.classList.add("is-js");
  let offset = 0;
  let speed = 0;
  let target = 1;
  let last = 0;
  let dist = 0;
  let base = 0;
  let visible = true;
  let raf: number | null = null;

  const measure = () => {
    const cs = getComputedStyle(tracks[0]);
    const gap = parseFloat(cs.columnGap || cs.gap) || 0;
    dist = tracks[0].getBoundingClientRect().width + gap;
    const dur = parseFloat(getComputedStyle(m).getPropertyValue("--clients-dur")) || 42;
    base = dist / dur;
  };
  const frame = (t: number) => {
    raf = null;
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    speed += (target - speed) * (1 - Math.exp(-dt / 0.18));
    if (Math.abs(target - speed) < 0.001) speed = target;
    offset -= speed * base * dt;
    if (dist && -offset >= dist) offset += dist;
    const tf = "translate3d(" + offset.toFixed(2) + "px,0,0)";
    tracks.forEach((tr) => (tr.style.transform = tf));
    if (visible) raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    L.on(m, "mouseenter", () => (target = 0));
    L.on(m, "mouseleave", () => (target = 1));
  }
  L.on(m, "focusin", () => (target = 0));
  L.on(m, "focusout", () => (target = 1));
  const io = new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
    if (visible) start();
  });
  io.observe(m);
  L.add(() => io.disconnect());
  L.on(window, "resize", measure);
  L.on(window, "load", measure);
  let alive = true;
  document.fonts?.ready.then(() => alive && measure());
  measure();
  speed = 1;
  start();
  return () => {
    alive = false;
    L.off();
    if (raf) cancelAnimationFrame(raf);
    m.classList.remove("is-js");
    tracks.forEach((tr) => (tr.style.transform = ""));
  };
}

export default function ClientsMarqueeBehavior() {
  useBehavior(initClientsMarquee);
  return null;
}
