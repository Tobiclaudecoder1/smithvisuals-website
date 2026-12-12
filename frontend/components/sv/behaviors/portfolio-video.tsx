"use client";

import { listeners, useBehavior } from "./use-behavior";

// Port von js/portfolio-video.js: Das Video lädt erst beim Klick auf Play.
function initPortfolioVideo() {
  const player = document.querySelector<HTMLElement>(".sv .portfolio-video__player");
  const btn = player?.querySelector<HTMLButtonElement>(".portfolio-video__play");
  const src = player?.dataset.videoSrc;
  if (!player || !btn || !src) return;
  const L = listeners();
  let video: HTMLVideoElement | null = null;
  L.on(btn, "click", () => {
    if (video) return;
    video = document.createElement("video");
    video.src = src;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("aria-label", btn.getAttribute("aria-label") || "Video");
    player.appendChild(video);
    player.classList.add("is-playing");
    video.play().catch(() => {});
  });
  return () => {
    L.off();
    if (video) {
      video.pause();
      video.remove();
      player.classList.remove("is-playing");
    }
  };
}

export default function PortfolioVideoBehavior() {
  useBehavior(initPortfolioVideo);
  return null;
}
