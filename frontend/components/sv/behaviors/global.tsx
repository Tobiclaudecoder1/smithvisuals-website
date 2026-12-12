"use client";

import { listeners, useBehavior } from "./use-behavior";

// Seitenweite Skripte des Entwurfs: js/reveal.js, js/video-interaction.js,
// js/interactions.js (3D-Karten, FAQ-Akkordeon), js/photo-credits.js.

function initReveal() {
  const items = document.querySelectorAll<HTMLElement>(".sv .reveal:not(.is-visible)");
  if (!items.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });
  const start = () => items.forEach((el) => io.observe(el));
  // Solange der Preloader liegt, würden Einflüge im ersten Viewport unsichtbar ablaufen.
  if (document.getElementById("preloader")) {
    window.addEventListener("preloader:hidden", start, { once: true });
    return () => {
      window.removeEventListener("preloader:hidden", start);
      io.disconnect();
    };
  }
  start();
  return () => io.disconnect();
}

function initLazyVideos() {
  const videos = Array.from(document.querySelectorAll<HTMLVideoElement>(".sv video[data-src]")).filter(
    (v) => !v.closest(".mw-folder") && !v.closest("[data-video-manual]"),
  );
  if (!videos.length) return;
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const L = listeners();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const video = entry.target as HTMLVideoElement;
      if (entry.isIntersecting) {
        video.dataset.inView = "1";
        if (!video.getAttribute("src")) video.setAttribute("src", video.dataset.src || "");
        video.play().catch(() => {});
      } else {
        video.dataset.inView = "";
        video.pause();
        if (isTouch) {
          video.removeAttribute("src");
          video.load();
        }
      }
    });
  }, { rootMargin: "300px 0px" });
  L.add(() => io.disconnect());

  videos.forEach((video) => {
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    io.observe(video);
    // Autoplay-Policy: Entstummen per Hover kann das Video pausieren. Dann
    // weiterspielen, notfalls stumm, statt einzufrieren.
    L.on(video, "pause", () => {
      if (video.dataset.inView !== "1") return;
      video.play().catch(() => {
        if (!video.muted) {
          video.muted = true;
          video.play().catch(() => {});
        }
      });
    });
    const target = video.closest("a") || video.parentElement;
    if (!target) return;
    if (!isTouch) {
      L.on(target, "mouseenter", () => {
        const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
        if (ua && !ua.hasBeenActive) return;
        video.muted = false;
      });
      L.on(target, "mouseleave", () => (video.muted = true));
    } else if (!video.closest("a")) {
      L.on(target, "click", () => {
        if (video.muted) {
          videos.forEach((v) => v !== video && (v.muted = true));
          video.muted = false;
        } else video.muted = true;
      });
    }
  });
  return () => L.off();
}

type AnimatedDetails = HTMLDetailsElement & { _anim?: Animation | null };

function initInteractions() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const L = listeners();

  if (!reduce && fine) {
    document.querySelectorAll<HTMLElement>(".sv .tilt-card").forEach((card) => {
      let raf = 0;
      L.on(card, "pointerenter", () => card.classList.add("is-tilting"));
      L.on(card, "pointermove", (e: PointerEvent) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          card.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2) + "deg");
          card.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
          card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
          card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
      });
      L.on(card, "pointerleave", () => {
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  // FAQ: weiches Auf- und Zuklappen, mit Maus per Hover
  const DUR = reduce ? 0 : 380;
  const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  const items = Array.from(document.querySelectorAll<AnimatedDetails>(".sv .faq__item"));
  const setOpen = (item: AnimatedDetails, open: boolean, animated: boolean) => {
    const summary = item.querySelector("summary");
    const answer = item.querySelector<HTMLElement>(".faq__answer");
    if (item._anim) {
      item._anim.cancel();
      item._anim = null;
    }
    item.classList.remove("is-closing", "is-opening-start");
    item.style.height = "";
    item.style.overflow = "";
    if (!animated || DUR === 0 || !item.animate || !summary || !answer) {
      item.open = open;
      return;
    }
    item.style.overflow = "hidden";
    const start = item.offsetHeight;
    if (open) {
      item.classList.add("is-opening-start");
      item.style.height = start + "px";
      item.open = true;
      const end = summary.offsetHeight + answer.offsetHeight + (item.offsetHeight - item.clientHeight);
      requestAnimationFrame(() => item.classList.remove("is-opening-start"));
      item._anim = item.animate({ height: [start + "px", end + "px"] }, { duration: DUR, easing: EASE });
    } else {
      item.classList.add("is-closing");
      const endClosed = summary.offsetHeight + (item.offsetHeight - item.clientHeight);
      item._anim = item.animate({ height: [start + "px", endClosed + "px"] }, { duration: DUR * 0.85, easing: EASE });
    }
    item._anim.onfinish = () => {
      item.open = open;
      item.classList.remove("is-closing", "is-opening-start");
      item.style.height = "";
      item.style.overflow = "";
      item._anim = null;
    };
  };
  items.forEach((item) => {
    const summary = item.querySelector("summary");
    L.on(summary, "click", (e: Event) => {
      e.preventDefault();
      setOpen(item, !item.open || item.classList.contains("is-closing"), true);
    });
  });
  if (fine && items.length) {
    let hoverTimer: number | undefined;
    items.forEach((item, idx) => {
      L.on(item, "mouseenter", () => {
        window.clearTimeout(hoverTimer);
        if (item.open && !item.classList.contains("is-closing")) return;
        hoverTimer = window.setTimeout(() => {
          items.forEach((other, j) => {
            if (j > idx && other.open && !other.classList.contains("is-closing")) setOpen(other, false, true);
          });
          setOpen(item, true, true);
        }, 250);
      });
      L.on(item, "mouseleave", () => window.clearTimeout(hoverTimer));
    });
    L.add(() => window.clearTimeout(hoverTimer));
  }
  return () => L.off();
}

// Fotos, die Carlution aufgenommen hat, tragen ein kleines Logo als Bildnachweis.
const CREDIT_FILES = ["w26-", "w27-", "w28-", "w29-", "w30-", "w31-", "w32-", "w33-", "w34-", "w12-unternehmen-carlution", "bento-videografie-rtl"];

function initPhotoCredits() {
  const added: HTMLElement[] = [];
  document.querySelectorAll<HTMLImageElement>('.sv img[src*="/assets/fotos/"]').forEach((img) => {
    const src = img.getAttribute("src") || "";
    if (!CREDIT_FILES.some((f) => src.includes(f))) return;
    const box = img.parentElement;
    if (!box || box.closest(".mw-photo") || box.querySelector(":scope > .photo-credit")) return;
    if (getComputedStyle(box).position === "static") box.style.position = "relative";
    const b = document.createElement("span");
    b.className = "photo-credit";
    b.setAttribute("aria-label", "Foto: Carlution");
    b.innerHTML = '<span class="photo-credit__txt">Foto</span><img src="/assets/logos/carlution-white.svg" alt="Carlution" width="56" height="20" decoding="async">';
    box.appendChild(b);
    added.push(b);
  });
  return () => added.forEach((b) => b.remove());
}

export default function GlobalBehaviors() {
  useBehavior(initPhotoCredits);
  useBehavior(initReveal);
  useBehavior(initLazyVideos);
  useBehavior(initInteractions);
  return null;
}
