/* eslint-disable @next/next/no-img-element */
import type { StimmenContent } from "@/lib/site/home/stimmen";
import { StimmenShowcase } from "./stimmen-showcase";

const PHOTO_CLASS = ["testimonials__bts-card--a", "testimonials__bts-card--b", "testimonials__bts-card--c"];
const PHOTO_SIZE: Array<[number, number]> = [[1000, 563], [1000, 563], [750, 1000]];

/** Kundenstimmen (Entwurf: sections/testimonials.html). */
export function StimmenSection({ c }: { c: StimmenContent }) {
  return (
    <section className="testimonials testimonials--showcase" id="testimonials">
      <div className="container testimonials__showcase-inner">
        <div className="testimonials__showcase-header reveal">
          <h2 className="section-title testimonials__showcase-title">{c.title}</h2>
          {c.photos.length > 0 ? (
            <div className="testimonials__bts" aria-label="Eindrücke von meinen Drehs">
              {c.photos.slice(0, 3).map((p, i) => (
                <figure key={p.src} className={`testimonials__bts-card ${PHOTO_CLASS[i]}`}>
                  <img src={p.src} width={PHOTO_SIZE[i][0]} height={PHOTO_SIZE[i][1]} loading="lazy" decoding="async" alt={p.alt} />
                </figure>
              ))}
            </div>
          ) : null}
        </div>

        <StimmenShowcase items={c.items} ctaLabel={c.ctaLabel} ctaHref={c.ctaHref} />
      </div>
    </section>
  );
}
