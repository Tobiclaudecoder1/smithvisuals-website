/* eslint-disable @next/next/no-img-element */
import type { KontaktContent } from "@/lib/site/home/kontakt";
import type { StudioContent } from "@/lib/site/studio-content";
import { Logo } from "@/components/sv/logo";
import { InstagramIcon, ShieldCheckIcon } from "@/components/sv/icons";
import { KontaktFormBlock } from "./kontakt-form";
import { PhoneIcon, WhatsappIcon } from "./kontakt-icons";

/** Kontakt: Info-Spalte mit Direktwegen, daneben das Formular in drei Schritten. */
export function KontaktSection({ c, studio, as: Heading = "h2" }: { c: KontaktContent; studio: StudioContent; as?: "h1" | "h2" }) {
  return (
    <section className="kontakt" id={c.sectionId || "kontakt"}>
      <div className="kontakt__container container">
        <div className="kontakt__heading">
          {c.eyebrow ? <p className="kontakt__eyebrow">{c.eyebrow}</p> : null}
          <Heading className="kontakt__title section-title">{c.title}</Heading>
          {c.lead ? <p className="kontakt__lead">{c.lead}</p> : null}
        </div>

        <div className="kontakt__split reveal--stagger">
          <div className="kontakt__info reveal">
            {c.imageSrc ? (
              <div className="kontakt__photo-wrap">
                <img src={c.imageSrc} alt={c.imageAlt} loading="lazy" width={1000} height={667} className="kontakt__photo" />
              </div>
            ) : null}

            <div className="kontakt__summary">
              <p className="kontakt__logo" aria-hidden="true">
                <Logo />
              </p>
              {c.text ? <p className="kontakt__text">{c.text}</p> : null}
              {c.badge ? (
                <p className="hwk-badge">
                  <ShieldCheckIcon />
                  <span>{c.badge}</span>
                </p>
              ) : null}
            </div>

            {studio.whatsappHref || studio.instagramHref ? (
              <div className="kontakt__quick">
                {c.quickLabel ? <p className="kontakt__quick-label">{c.quickLabel}</p> : null}
                <div className="kontakt__quick-links">
                  {studio.whatsappHref ? (
                    <a className="kontakt__quick-link btn btn--primary" href={studio.whatsappHref} target="_blank" rel="noopener noreferrer" aria-label="Schreiben Sie mir auf WhatsApp">
                      <WhatsappIcon size={20} />
                      WhatsApp
                    </a>
                  ) : null}
                  {studio.instagramHref ? (
                    <a className="kontakt__quick-link btn btn--primary" href={studio.instagramHref} target="_blank" rel="noopener noreferrer" aria-label="Schreiben Sie mir auf Instagram">
                      <InstagramIcon size={20} strokeWidth={2} />
                      Instagram
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}

            <ul className="kontakt__list">
              {studio.email ? (
                <li className="kontakt__item">
                  <span className="kontakt__icon" aria-hidden="true">
                    <MailIcon />
                  </span>
                  <span className="kontakt__item-body">
                    <span className="kontakt__item-label">E-Mail</span>
                    <a className="kontakt__item-value" href={`mailto:${studio.email}`}>
                      {studio.email}
                    </a>
                  </span>
                </li>
              ) : null}
              {studio.phone ? (
                <li className="kontakt__item">
                  <span className="kontakt__icon" aria-hidden="true">
                    <PhoneIcon size={20} />
                  </span>
                  <span className="kontakt__item-body">
                    <span className="kontakt__item-label">Telefon</span>
                    <a className="kontakt__item-value" href={studio.phoneHref}>
                      {studio.phone}
                    </a>
                  </span>
                </li>
              ) : null}
            </ul>
          </div>

          <KontaktFormBlock
            form={c.form}
            contact={{ email: studio.email, whatsappHref: studio.whatsappHref, phone: studio.phone }}
          />
        </div>

        {studio.email ? (
          <div className="kontakt__bigmail reveal">
            {c.bigmailLabel ? <p className="kontakt__bigmail-label">{c.bigmailLabel}</p> : null}
            <a className="kontakt__bigmail-link" href={`mailto:${studio.email}`} data-text={studio.email}>
              {studio.email}
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}
