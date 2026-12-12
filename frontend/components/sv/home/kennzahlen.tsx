/* eslint-disable @next/next/no-img-element */
import { Fragment } from "react";
import type { KennzahlenContent } from "@/lib/site/home/kennzahlen";

/** Kennzahlen-Band (Entwurf: sections/kennzahlen.html). */
export function KennzahlenSection({ c }: { c: KennzahlenContent }) {
  return (
    <section className="kennzahlen" id="kennzahlen" aria-label="Kennzahlen">
      <div className="kennzahlen__media" aria-hidden="true">
        <img src={c.imageSrc} alt={c.imageAlt} loading="lazy" width={1920} height={1282} className="kennzahlen__bg-img" />
        <div className="kennzahlen__overlay" />
      </div>
      <div className="container kennzahlen__inner reveal">
        <p className="kennzahlen__headline">
          {c.items.map((k, i) => (
            <Fragment key={`${k.value}-${i}`}>
              {i > 0 ? (
                <span className="kennzahlen__dot" aria-hidden="true">
                  &middot;
                </span>
              ) : null}
              <span className="kennzahlen__item">
                {k.before ? `${k.before} ` : null}
                <strong className="kennzahlen__num">{k.value}</strong>
                {k.after ? ` ${k.after}` : null}
              </span>
            </Fragment>
          ))}
        </p>
        {c.text ? <p className="kennzahlen__sub">{c.text}</p> : null}
      </div>
    </section>
  );
}
