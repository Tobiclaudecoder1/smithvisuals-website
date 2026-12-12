import Link from "next/link";
import { Logo } from "./logo";
import { InstagramIcon } from "./icons";
import type { ChromeContent } from "@/lib/site/home/chrome";
import NavBehavior from "./behaviors/nav";

/**
 * Hauptnavigation aus dem Entwurf (sections/nav.html). Auf der Startseite
 * steht sie im DOM nach der Hero-Bühne und rastet beim Scrollen ein; auf
 * Unterseiten steht sie oben.
 */
export function SvNav({ chrome, instagramHref }: { chrome: ChromeContent; instagramHref: string }) {
  return (
    <>
      <header className="nav" id="site-nav">
        <div className="nav__bar container">
          <Link className="nav__logo" href="/" aria-label="Zur Startseite">
            <Logo />
          </Link>

          <nav className="nav__links" aria-label="Hauptnavigation">
            <ul className="nav__list">
              {chrome.nav.map((l) => (
                <li key={l.href + l.label}>
                  <a href={l.href} className="nav__link">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            {instagramHref ? (
              <a className="nav__social" href={instagramHref} aria-label="Smith Visuals auf Instagram" target="_blank" rel="noopener noreferrer">
                <InstagramIcon />
              </a>
            ) : null}
            <a href={chrome.ctaHref} className="btn btn--primary nav__cta">
              {chrome.ctaLabel}
            </a>
          </nav>

          <button type="button" className="nav__toggle" id="nav-toggle" aria-expanded="false" aria-controls="nav-mobile" aria-label="Menü öffnen">
            <span className="nav__toggle-bar" aria-hidden="true" />
            <span className="nav__toggle-bar" aria-hidden="true" />
            <span className="nav__toggle-bar" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="nav__mobile" id="nav-mobile" data-state="closed" inert>
        <button type="button" className="nav__scrim" id="nav-scrim" aria-label="Menü schließen" tabIndex={-1} />
        <div className="nav__drawer" role="dialog" aria-label="Mobile Navigation">
          <ul className="nav__drawer-list">
            {chrome.nav.map((l) => (
              <li key={l.href + l.label}>
                <a href={l.href} className="nav__drawer-link">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <a href={chrome.ctaHref} className="btn btn--primary nav__drawer-cta">
            {chrome.ctaLabel}
          </a>
          {instagramHref ? (
            <a className="nav__drawer-social" href={instagramHref} aria-label="Smith Visuals auf Instagram" target="_blank" rel="noopener noreferrer">
              <InstagramIcon />
              <span>Instagram</span>
            </a>
          ) : null}
        </div>
      </div>
      <NavBehavior />
    </>
  );
}
