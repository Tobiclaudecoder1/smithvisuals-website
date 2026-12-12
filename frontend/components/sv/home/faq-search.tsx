"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Suche und Themenfilter über die FAQ-Liste derselben Sektion. Die Fragen
 * rendert der Server vollständig; hier wird nur `hidden` gesetzt, damit die
 * Seite ohne JavaScript alle Antworten zeigt und Suchmaschinen sie lesen.
 */
export function FaqSearch({ topics }: { topics: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [hits, setHits] = useState<number | null>(null);
  const inputId = useId();

  useEffect(() => {
    const list = ref.current?.closest("section")?.querySelector(".faq__list");
    if (!list) return;
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const item of list.querySelectorAll<HTMLDetailsElement>(".faq__item")) {
      const text = item.dataset.search ?? "";
      const match = (!topic || item.dataset.topic === topic) && words.every((w) => text.includes(w));
      item.hidden = !match;
      if (match) count += 1;
    }
    setHits(words.length || topic ? count : null);
  }, [query, topic]);

  return (
    <div className="faq-search" ref={ref}>
      <label className="faq-search__field" htmlFor={inputId}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="visually-hidden">Fragen durchsuchen</span>
        <input
          id={inputId}
          type="search"
          className="faq-search__input"
          placeholder="Frage suchen, z. B. Kosten, Skript, Event"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
        />
      </label>

      {topics.length > 1 ? (
        <div className="faq-search__topics" role="group" aria-label="Nach Thema filtern">
          <button type="button" className="faq-search__chip" aria-pressed={topic === ""} onClick={() => setTopic("")}>
            Alle
          </button>
          {topics.map((t) => (
            <button key={t} type="button" className="faq-search__chip" aria-pressed={topic === t} onClick={() => setTopic(topic === t ? "" : t)}>
              {t}
            </button>
          ))}
        </div>
      ) : null}

      <p className="faq-search__status" aria-live="polite">
        {hits === null ? "" : hits === 0 ? "Keine passende Frage gefunden. Schreiben Sie mir einfach direkt." : `${hits} ${hits === 1 ? "Frage" : "Fragen"}`}
      </p>
    </div>
  );
}
