/* eslint-disable @next/next/no-img-element */
import type { UeberMichContent } from "@/lib/site/home/ueber-mich";
import type { StudioContent } from "@/lib/site/studio-content";

/** Über mich (Entwurf: sections/behind-scenes.html). LinkedIn-Link aus den Stammdaten. */
export function UeberMichSection({ c, studio, as: Heading = "h2" }: { c: UeberMichContent; studio: StudioContent; as?: "h1" | "h2" }) {
  const mobile = c.paragraphsMobile.length > 0 ? c.paragraphsMobile : null;
  return (
    <section className="behind-scenes" id="ueber-mich">
      <div className="container behind-scenes__container">
        <div className="behind-scenes__top reveal--stagger">
          <div className="behind-scenes__content reveal">
            {c.eyebrow ? <p className="eyebrow behind-scenes__eyebrow">{c.eyebrow}</p> : null}
            <Heading className="behind-scenes__heading">{c.name}</Heading>
            {c.subline ? <p className="behind-scenes__subline">{c.subline}</p> : null}

            {c.lead ? <p className="behind-scenes__lead">{c.lead}</p> : null}
            {studio.linkedinHref ? (
              <a
                className="behind-scenes__linkedin"
                href={studio.linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${c.name} auf LinkedIn (öffnet in neuem Tab)`}
              >
                <span className="behind-scenes__linkedin-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" focusable="false">
                    <path
                      fill="currentColor"
                      d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"
                    />
                  </svg>
                </span>
                <span className="behind-scenes__linkedin-text">
                  <span className="behind-scenes__linkedin-label">{c.linkedinLabel}</span>
                  <span className="behind-scenes__linkedin-name">{c.linkedinText}</span>
                </span>
                <span className="behind-scenes__linkedin-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </a>
            ) : null}

            <div className={`behind-scenes__prose${mobile ? " behind-scenes__prose--desktop" : ""}`}>
              {c.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {mobile ? (
              <div className="behind-scenes__prose behind-scenes__prose--mobile">
                {mobile.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            ) : null}
          </div>

          <div className="behind-scenes__media-stack reveal">
            <figure className="behind-scenes__media">
              <img className="behind-scenes__photo" src={c.portrait.src} width={1000} height={667} loading="lazy" decoding="async" alt={c.portrait.alt} />
            </figure>
            {c.secondary.src ? (
              <figure className="behind-scenes__secondary-media">
                <img className="behind-scenes__secondary-photo" src={c.secondary.src} width={750} height={1000} loading="lazy" decoding="async" alt={c.secondary.alt} />
                {c.secondaryCaption ? <figcaption className="behind-scenes__caption">{c.secondaryCaption}</figcaption> : null}
              </figure>
            ) : null}
            {c.photos.length > 0 ? (
              <div className="behind-scenes__bts">
                {c.photos.map((p) => (
                  <figure key={p.src} className="behind-scenes__bts-item">
                    <img src={p.src} width={1000} height={667} loading="lazy" decoding="async" alt={p.alt} />
                  </figure>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {c.stats.length > 0 ? (
          <div className="behind-scenes__stats reveal--stagger" aria-label="Kennzahlen">
            {c.stats.map((s) => (
              <div key={s.label} className="behind-scenes__stat reveal">
                <span className="behind-scenes__stat-num">{s.value}</span>
                <span className="behind-scenes__stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="behind-scenes__bottom reveal--stagger">
          <div className="behind-scenes__trust reveal">
            <h3 className="behind-scenes__trust-title">{c.trustTitle}</h3>
            <ul className="behind-scenes__trust-list">
              {c.trustItems.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="behind-scenes__cta-box reveal">
            <h3 className="behind-scenes__cta-title">{c.ctaTitle}</h3>
            <p className="behind-scenes__cta-text">{c.ctaText}</p>
            <a href={c.ctaHref} className="btn btn--primary">
              {c.ctaLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
