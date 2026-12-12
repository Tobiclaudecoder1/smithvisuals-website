import Link from "next/link";
import { Logo } from "./logo";
import { InstagramIcon, LinkedinIcon, ShieldCheckIcon } from "./icons";
import type { ChromeContent } from "@/lib/site/home/chrome";
import type { StudioContent } from "@/lib/site/studio-content";

/** Footer aus dem Entwurf (sections/footer.html). */
export function SvFooter({ chrome, studio }: { chrome: ChromeContent; studio: StudioContent }) {
  return (
    <footer className="footer">
      <div className="footer__blob" aria-hidden="true" />
      <div className="footer__container container">
        <div className="footer__upper">
          <div className="footer__brand">
            <Link className="footer__logo-link" href="/" aria-label="Zur Startseite">
              <Logo as="p" />
            </Link>
            {chrome.footerText ? <p className="footer__desc">{chrome.footerText}</p> : null}
            {chrome.badge ? (
              <p className="hwk-badge">
                <ShieldCheckIcon />
                <span>{chrome.badge}</span>
              </p>
            ) : null}
            <div className="footer__social">
              {studio.instagramHref ? (
                <a className="footer__social-link" href={studio.instagramHref} target="_blank" rel="noopener noreferrer" aria-label="Smith Visuals auf Instagram">
                  <InstagramIcon size={20} strokeWidth={2} />
                </a>
              ) : null}
              {studio.linkedinHref ? (
                <a className="footer__social-link" href={studio.linkedinHref} target="_blank" rel="noopener noreferrer" aria-label="Tobiasz Smith auf LinkedIn">
                  <LinkedinIcon size={20} />
                </a>
              ) : null}
            </div>
          </div>

          <div className="footer__links">
            {chrome.footerColumns.map((col, i) => (
              <nav key={col.heading} className="footer__links-col" aria-labelledby={`footer-heading-${i}`}>
                <p className="footer__links-heading" id={`footer-heading-${i}`}>
                  {col.heading}
                </p>
                <ul className="footer__links-list">
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <a href={l.href}>{l.label}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="footer__lower">
          <p>{chrome.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
