/* eslint-disable @next/next/no-img-element */
import type { AblaufContent } from "@/lib/site/home/ablauf";
import { Carousel } from "@/components/sv/carousel";
import { HeadingWithTip } from "@/components/sv/info-tip";

/** „Mein Ablauf“: Schritte als geordnete Liste, ohne Deko-Nummern. */
export function AblaufSection({ c }: { c: AblaufContent }) {
  return (
    <section className="ablauf" id="ablauf">
      <div className="container ablauf__inner">
        <div className="ablauf__header reveal">
          {c.eyebrow ? <p className="eyebrow">{c.eyebrow}</p> : null}
          <HeadingWithTip className="section-title ablauf__title" title={c.title} tip={c.lead} />
        </div>

        <div className="ablauf__layout">
          <Carousel as="ol" label={c.title} className="reveal">
            {c.steps.map((s) => (
              <li key={s.title} className="ablauf__step">
                <h3 className="ablauf__step-title">{s.title}</h3>
                <p className="ablauf__step-text">{s.text}</p>
              </li>
            ))}
          </Carousel>

          {c.imageSrc ? (
            <div className="ablauf__media reveal">
              <img src={c.imageSrc} alt={c.imageAlt} loading="lazy" width={1280} height={1920} className="ablauf__photo" />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
