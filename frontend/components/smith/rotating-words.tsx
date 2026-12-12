"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion";

/** Ein Begriff nach dem anderen, wie eine Bauchbinde im Schnitt. */
export function RotatingWords({ words, interval = 2200 }: { words: string[]; interval?: number }) {
  const [i, setI] = useState(0);
  const reduced = usePrefersReducedMotion();
  const list = words.filter(Boolean);

  useEffect(() => {
    if (reduced || list.length < 2) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % list.length), interval);
    return () => window.clearInterval(id);
  }, [reduced, list.length, interval]);

  if (list.length === 0) return null;
  // Alle Begriffe liegen übereinander in derselben Rasterzelle: die Breite
  // richtet sich nach dem längsten, nichts wird abgeschnitten.
  return (
    <span className="relative inline-grid align-baseline" aria-live="off">
      <span className="sr-only">{list.join(", ")}</span>
      {list.map((word, idx) => (
        <span
          key={idx === i ? `${word}-active` : word}
          aria-hidden
          className="whitespace-nowrap text-sv-paper [grid-area:1/1]"
          style={
            idx !== i
              ? { opacity: 0 }
              : reduced
                ? undefined
                : { animation: `sv-word ${interval}ms cubic-bezier(.22,1,.36,1) both` }
          }
        >
          {word}
        </span>
      ))}
    </span>
  );
}
