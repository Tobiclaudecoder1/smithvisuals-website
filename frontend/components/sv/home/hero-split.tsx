import { LogoIcon } from "../logo";
import type { ChromeContent } from "@/lib/site/home/chrome";
import type { HeroChoiceIcon, HeroSplitContent } from "@/lib/site/home/hero-split";
import HeroBehavior from "../behaviors/hero";

const CHOICE_ICONS: Record<HeroChoiceIcon, React.ReactNode> = {
  event: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 7h12v10H3z" />
      <path d="M15 10l6-3v10l-6-3" />
    </svg>
  ),
  batch: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  imagefilm: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5l6 3.5-6 3.5z" />
    </svg>
  ),
  podcast: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  ),
};

/**
 * Kopfbereich (sections/hero.html, Variante „split“). Eigene Schnellnavigation
 * oben; die Hauptnavigation folgt im DOM danach und blendet beim Scrollen ein.
 */
export function HeroSplitSection({ c, chrome }: { c: HeroSplitContent; chrome: ChromeContent }) {
  return (
    <section className="hero hero--split" id="hero">
      <header className="hero__top">
        <a className="hero__brand" href="#hero" aria-label="Smith Visuals">
          <LogoIcon className="hero__brand-icon" />
          <span>Smith Visuals</span>
        </a>
        <nav className="hero__menu" aria-label="Schnellnavigation">
          {chrome.nav.map((l) => (
            <a key={l.href + l.label} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <a className="hero__top-cta" href={chrome.ctaHref}>
          {chrome.ctaLabel}
        </a>
      </header>
      <div className="hero__inner">
        <div className="hero__copy">
          {c.eyebrow ? <p className="hero__eyebrow">{c.eyebrow}</p> : null}
          <h1 className="hero__title">
            {c.titleLine1}
            {c.titleLine2 ? (
              <>
                <br />
                {c.titleLine2}
              </>
            ) : null}
          </h1>
          {c.lead ? <p className="hero__lead">{c.lead}</p> : null}
          <div className="hero__picker">
            <p className="hero__ask" id="hero-ask">
              {c.ask}
            </p>
            <ul className="hero__choices" aria-labelledby="hero-ask">
              {c.choices.map((ch) => (
                <li key={ch.title}>
                  <a
                    className="hero-choice"
                    href={ch.href}
                    data-select-inquiry={ch.inquiry || undefined}
                    data-focus={ch.focus || undefined}
                    data-nudge-label={ch.title}
                    data-nudge-title={ch.nudgeTitle}
                    data-nudge-text={ch.nudgeText}
                    data-nudge-btn={ch.nudgeButton}
                  >
                    {CHOICE_ICONS[ch.icon] ?? CHOICE_ICONS.imagefilm}
                    <span>
                      <strong>{ch.title}</strong>
                      <small>{ch.text}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <a className="hero__cta" href={c.ctaHref}>
              {c.ctaLabel} <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>
        <div className="hero__media">
          <div className="hero__video-container">
            <video
              id="hero-video"
              data-landscape-only
              data-src-wide={c.videoSrc}
              data-src-small={c.videoSmallSrc || c.videoSrc}
              className="hero__video"
              autoPlay
              muted
              loop
              playsInline
              poster={c.posterSrc}
              preload="metadata"
              aria-label={c.videoLabel}
            >
              {c.videoSmallSrc ? <source src={c.videoSmallSrc} type="video/mp4" media="(max-width: 767px)" /> : null}
              <source src={c.videoSrc} type="video/mp4" />
              <track kind="captions" src="/assets/captions/none.vtt" srcLang="de" label="Keine Sprache" />
            </video>
          </div>

          <div className="hero__controls">
            <button type="button" className="hero__sound-toggle" id="hero-sound-toggle" aria-label="Ton einschalten" title="Ton ein-/ausschalten">
              <svg className="hero__sound-icon hero__sound-icon--muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
              <svg className="hero__sound-icon hero__sound-icon--unmuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
              <span className="hero__sound-label">Ton an</span>
            </button>
          </div>
        </div>
      </div>

      <a className="hero__scroll" href="#hero-intro" aria-label="Nach unten scrollen">
        <span className="hero__scroll-label">Scroll</span>
        <svg className="hero__scroll-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
      </a>
      <HeroBehavior />
    </section>
  );
}
