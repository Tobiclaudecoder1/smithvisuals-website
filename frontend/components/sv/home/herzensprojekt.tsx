/* eslint-disable @next/next/no-img-element */
import type { HerzensprojektContent } from "@/lib/site/home/herzensprojekt";
import PortfolioVideoBehavior from "../behaviors/portfolio-video";

/** Ein Herzensprojekt (Entwurf: sections/portfolio-video.html). Video lädt per Klick. */
export function HerzensprojektSection({ c }: { c: HerzensprojektContent }) {
  return (
    <section className="portfolio-video" id="portfolio-video">
      <div className="container portfolio-video__inner">
        <div className="portfolio-video__text reveal">
          <h2 className="section-title portfolio-video__title">{c.title}</h2>
          <p className="portfolio-video__lead">{c.text}</p>
          {c.creditLabel && c.partnerName ? (
            <p className="portfolio-video__credit">
              <span>{c.creditLabel}</span>
              <a className="portfolio-video__partner" href={c.partnerHref} target="_blank" rel="noopener noreferrer">
                {c.partnerLogo ? <img src={c.partnerLogo} alt="" width={120} height={148} loading="lazy" /> : null}
                <span className="portfolio-video__partner-name">{c.partnerName}</span>
                {c.partnerDomain ? <span className="portfolio-video__partner-url">{c.partnerDomain}</span> : null}
              </a>
            </p>
          ) : null}
        </div>

        <div className="portfolio-video__player reveal" data-video-src={c.videoSrc}>
          <img className="portfolio-video__thumb" src={c.posterSrc} alt={c.posterAlt} loading="lazy" width={1920} height={1080} />
          <button type="button" className="portfolio-video__play" aria-label={c.playLabel}>
            <span className="portfolio-video__play-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" width="26" height="26" focusable="false">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        </div>
      </div>
      <PortfolioVideoBehavior />
    </section>
  );
}
