"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Stimme } from "@/lib/site/home/stimmen";

/** Zitat + Logo-Raster; Port von js/testimonials-showcase.js (Wechsel alle 8 s, Klick stoppt). */
export function StimmenShowcase({ items, ctaLabel, ctaHref }: { items: Stimme[]; ctaLabel: string; ctaHref: string }) {
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0);
  const [animating, setAnimating] = useState(false);
  const auto = useRef(true);
  const timer = useRef<number | undefined>(undefined);
  const activeRef = useRef(0);

  // Zitat kurz ausblenden, dann wechseln (wie im Entwurf, 200 ms).
  const select = useCallback((idx: number) => {
    if (idx === activeRef.current) return;
    activeRef.current = idx;
    setActive(idx);
    setAnimating(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShown(idx);
      setAnimating(false);
    }, 200);
  }, []);

  useEffect(() => {
    if (items.length < 2) return;
    const id = window.setInterval(() => {
      if (auto.current) select((activeRef.current + 1) % items.length);
    }, 8000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(timer.current);
    };
  }, [items.length, select]);

  const item = items[shown];
  if (!item) return null;

  return (
    <div className="testimonials__showcase-layout reveal">
      <div className="testimonials__quote-col">
        <span className="testimonials__big-quote" aria-hidden="true">
          &ldquo;
        </span>
        <div className={`testimonials__quote-box${animating ? " is-animating" : ""}`}>
          <blockquote className="testimonials__quote-text" id="showcase-quote">
            {item.quote}
          </blockquote>
          <div className="testimonials__author-info">
            <p className="testimonials__author-name" id="showcase-author">
              {item.author}
            </p>
            <p className="testimonials__author-branch" id="showcase-branch">
              {item.branch}
            </p>
          </div>
        </div>
      </div>

      <div className="testimonials__grid-col">
        <div className="testimonials__logo-grid" role="tablist" aria-label="Kundenstimmen Auswahl">
          {items.map((s, i) => (
            <button
              key={s.author + i}
              type="button"
              className={`testimonials__logo-btn${i === active ? " is-active" : ""}`}
              role="tab"
              aria-selected={i === active}
              onClick={() => {
                auto.current = false;
                select(i);
              }}
            >
              <img src={s.logo} alt={s.logoAlt || s.author} className="testimonials__logo-img" />
              <span className="testimonials__logo-indicator" aria-hidden="true" />
            </button>
          ))}
          {ctaLabel ? (
            <a className="testimonials__logo-btn testimonials__logo-cta" href={ctaHref}>
              <span className="testimonials__logo-cta-plus" aria-hidden="true">
                +
              </span>
              <span className="testimonials__logo-cta-text">{ctaLabel}</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
