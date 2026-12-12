/* eslint-disable @next/next/no-img-element */
import type { ShortFormContent } from "@/lib/site/home/short-form";
import ShortFormStepsBehavior from "../behaviors/short-form-steps";

const CAL_DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "Mo", "Di"];

/**
 * „So viel steckt in einem Drehtag.“ (sections/short-form.html). Die drei
 * Schritte schalten die Bühne rechts um; die Schritte sind eine Liste ohne
 * sichtbare Nummern. Die Mock-Oberflächen (Skript, Drehplan) sind Illustration.
 */
export function ShortFormSection({ c }: { c: ShortFormContent }) {
  const steps = [c.stepPlan, c.stepShoot, c.stepPost];
  return (
    <section className="short-form" id="short-form-serie">
      <div className="container short-form__inner">
        <div className="short-form__header reveal">
          {c.eyebrow ? <p className="eyebrow">{c.eyebrow}</p> : null}
          <h2 className="section-title short-form__title">{c.title}</h2>
        </div>

        {c.stats.length > 0 ? (
          <div className="short-form__stats reveal--stagger" aria-label="Ergebnisse aus einem Drehtag">
            {c.stats.map((s) => (
              <div key={s.value + s.reference} className="short-form__stat tilt-card reveal">
                <span className="short-form__stat-num">{s.value}</span>
                <span className="short-form__stat-ref">{s.reference}</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="short-form__split reveal--stagger">
          <div className="short-form__content reveal">
            <p className="short-form__lead">{c.lead}</p>

            <ol className="short-form__steps" role="tablist" aria-label="Ablauf in drei Schritten">
              {steps.map((label, i) => (
                <li key={i} className="short-form__step" role="presentation">
                  <button
                    type="button"
                    className={`short-form__step-btn${i === 0 ? " is-active" : ""}`}
                    role="tab"
                    id={`sf-tab-${i}`}
                    aria-controls={`sf-scene-${i}`}
                    aria-selected={i === 0}
                    tabIndex={i === 0 ? undefined : -1}
                    data-step={i}
                  >
                    <span className="short-form__step-text">{label}</span>
                    <span className="short-form__step-bar" aria-hidden="true">
                      <i />
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="short-form__actions">
              <a href={c.ctaHref} className="btn btn--primary" data-select-inquiry={c.ctaInquiry || undefined} data-paket-label={c.ctaPaket || undefined}>
                {c.ctaLabel}
              </a>
            </div>
          </div>

          <div className="short-form__media reveal">
            <div className="sf-stage" data-scene="0">
              <div className="sf-scene sf-scene--plan is-active" id="sf-scene-0" role="tabpanel" aria-labelledby="sf-tab-0">
                <figure className="sf-plan__photo">
                  <img src={c.planImage} alt={c.planImageAlt} loading="lazy" width={1920} height={1283} />
                </figure>
                <div className="sf-plan__topics" aria-hidden="true">
                  <span className="sf-plan__topic">Ratgeber</span>
                  <span className="sf-plan__topic">Trend</span>
                  <span className="sf-plan__topic">Behind the Scenes</span>
                </div>
                <div className="sf-script" aria-hidden="true">
                  <div className="sf-script__head">
                    <span className="sf-script__tag">Skript</span>
                    <span className="sf-script__no">Video 05 / 40</span>
                  </div>
                  <p className="sf-script__title">Winterräder richtig einlagern</p>
                  <ul className="sf-script__list">
                    <li>
                      <span className="sf-check" />
                      <b>Hook</b> „Drei Fehler, die Ihre Reifen ruinieren.“
                    </li>
                    <li>
                      <span className="sf-check" />
                      <b>Sprecher</b> Serviceleiter, vor der Werkstatt
                    </li>
                    <li>
                      <span className="sf-check" />
                      <b>Schluss</b> Termin direkt online buchen
                    </li>
                  </ul>
                  <div className="sf-script__foot">
                    <span className="sf-script__ok">Freigegeben</span>
                  </div>
                </div>
              </div>

              <div className="sf-scene sf-scene--shoot" id="sf-scene-1" role="tabpanel" aria-labelledby="sf-tab-1">
                <div className="sf-shotlist" aria-hidden="true">
                  <p className="sf-shotlist__head">Drehplan</p>
                  <ol className="sf-shotlist__list">
                    <li className="is-done">Begrüßung Showroom</li>
                    <li className="is-done">Ratgeber Reifen</li>
                    <li className="is-live">Trend-Video Team</li>
                    <li>Fahrzeugvorstellung</li>
                    <li>Interview Chef</li>
                  </ol>
                </div>
                <figure className="sf-cam">
                  <img src={c.shootImage} alt={c.shootImageAlt} loading="lazy" width={1280} height={1920} />
                  <div className="sf-cam__ui" aria-hidden="true">
                    <span className="sf-cam__corner sf-cam__corner--tl" />
                    <span className="sf-cam__corner sf-cam__corner--tr" />
                    <span className="sf-cam__corner sf-cam__corner--bl" />
                    <span className="sf-cam__corner sf-cam__corner--br" />
                    <span className="sf-cam__grid" />
                    <span className="sf-cam__rec">
                      <i />
                      REC
                    </span>
                    <span className="sf-cam__tc" data-tc="">
                      00:00:00:00
                    </span>
                    <span className="sf-cam__meter">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="sf-cam__count">
                      Video <b data-count="">12</b> / 40
                    </span>
                  </div>
                </figure>
              </div>

              <div className="sf-scene sf-scene--post" id="sf-scene-2" role="tabpanel" aria-labelledby="sf-tab-2">
                <div className="sf-cal" role="img" aria-label="Content-Plan mit fertigen Hochformat-Videos, die nacheinander veröffentlicht werden">
                  <div className="sf-cal__head">
                    <span className="sf-cal__tag">Content-Plan</span>
                    <span className="sf-cal__count">
                      <b data-live="">0</b> / {c.planThumbs.length} live
                    </span>
                  </div>
                  <ol className="sf-cal__grid" aria-hidden="true">
                    {c.planThumbs.map((src, i) => (
                      <li key={i} className="sf-cal__item">
                        <span className="sf-cal__day">{CAL_DAYS[i % CAL_DAYS.length]}</span>
                        <img src={src} alt="" loading="lazy" width={240} height={426} />
                        <span className="sf-cal__status">
                          <span className="sf-cal__planned">Geplant</span>
                          <span className="sf-cal__live">Live</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="sf-toast" aria-hidden="true">
                  <span className="sf-toast__icon" />
                  <span className="sf-toast__text">
                    <b>Neues Reel ist online</b>
                    <span>Instagram · TikTok · LinkedIn</span>
                  </span>
                </div>
              </div>
              {c.stageBadge ? <span className="sf-badge">{c.stageBadge}</span> : null}
            </div>
          </div>
        </div>
      </div>
      <ShortFormStepsBehavior />
    </section>
  );
}
