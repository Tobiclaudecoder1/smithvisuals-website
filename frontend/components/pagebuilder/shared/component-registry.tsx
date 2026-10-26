/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import Hero1, {
  type Hero1Props,
} from "@/components/pagebuilder/default-components/hero/hero1";
import Hero1WithForm, {
  type Hero1WithFormProps,
} from "@/components/pagebuilder/default-components/hero/hero1-withform";
import Hero2, {
  type Hero2Highlight,
} from "@/components/pagebuilder/default-components/hero/hero2";
import Hero3, {
  type Hero3Props,
} from "@/components/pagebuilder/default-components/hero/hero3";
import Hero4, {
  type Hero4Props,
} from "@/components/pagebuilder/default-components/hero/hero4";
import Hero5, {
  type Hero5Props,
} from "@/components/pagebuilder/default-components/hero/hero5";
import Hero6, {
  type Hero6Props,
} from "@/components/pagebuilder/default-components/hero/hero6";
import Hero7, {
  type Hero7Props,
} from "@/components/pagebuilder/default-components/hero/hero7";
import {
  getDefaultLandingPage1Props,
  } from "@/components/pagebuilder/default-components/pages/landingPage1";
import SectionHeading, {
  type SectionHeadingProps,
} from "@/components/pagebuilder/default-components/section-heading";
import ContactFormView1, {
  type ContactFormView1Props,
} from "@/components/pagebuilder/default-components/contact-form-view-1";
import ContactSection1, {
  type ContactSection1Props,
} from "@/components/pagebuilder/default-components/contact-section-1";
import Faq1, { type FaqItem } from "@/components/pagebuilder/default-components/faq-1";
import ContentBlock1 from "@/components/pagebuilder/default-components/content-block-1";
import ImageTextSplit1 from "@/components/pagebuilder/default-components/image-text-split-1";
import CountdownTimer1 from "@/components/pagebuilder/default-components/countdown-timer-1";
import TextWithImageCards1 from "@/components/pagebuilder/default-components/text-with-image-cards-1";
import DividerSection1 from "@/components/pagebuilder/default-components/divider-section-1";
import EventListView1 from "@/components/pagebuilder/default-components/event-list-view-1";
import CardGrid1, { type CardGridItem } from "@/components/pagebuilder/default-components/card-grid-1";
import {
  getPropsClassName,
  renderBuilderRuntimeHtml,
} from "@/lib/page-builder/runtime-html";
import type { BuilderProps } from "@/lib/page-builder/types";
import { LIBRARY_COMPONENTS } from "@/components/pagebuilder/default-components/library/registry-library";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import BeforeAfter1, { type BeforeAfterProps } from "@/components/pagebuilder/default-components/before-after-1";
import BeforeAfterGrid1 from "@/components/pagebuilder/default-components/before-after-grid-1";
import CoachIntro1, { type CoachIntro1Props } from "@/components/pagebuilder/default-components/coach-intro-1";
import AppShowcase1, { type AppShowcase1Props } from "@/components/pagebuilder/default-components/app-showcase-1";
import AudienceSegments1, { type AudienceSegments1Props } from "@/components/pagebuilder/default-components/audience-segments-1";
import CvTimeline1 from "@/components/pagebuilder/default-components/cv-timeline-1";
import FixedSectionJump, { type FixedSectionJumpProps } from "@/components/pagebuilder/default-components/fixed-section-jump";
import InstagramGrid1, { type InstagramGrid1Props } from "@/components/pagebuilder/default-components/instagram-grid-1";
import KpiGrid1 from "@/components/pagebuilder/default-components/kpi-grid-1";
import Method1 from "@/components/pagebuilder/default-components/method-1";
import OurCustomers from "@/components/pagebuilder/default-components/our-customers";
import PartnersStrip1, { type PartnersStrip1Props } from "@/components/pagebuilder/default-components/partners-strip-1";
import Publications1, { type Publications1Props } from "@/components/pagebuilder/default-components/publications-1";
import ScrollProgressWidget, { type ScrollProgressWidgetProps } from "@/components/pagebuilder/default-components/scroll-progress-widget";
import VideoPlaylist1, { type VideoPlaylist1Props } from "@/components/pagebuilder/default-components/video-playlist-1";

// Inline SVG, not a hotlinked stock photo. The old default pointed at
// images.unsplash.com, so every visitor of a page using a builder image with
// default props sent their IP and referrer to a third party — which the cookie
// banner and the Datenschutzerklärung explicitly promise does not happen.
const FALLBACK_IMAGE =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">' +
      '<rect width="1600" height="900" fill="#e5e7eb"/>' +
      '<path d="M640 620l180-220 140 170 90-100 130 150z" fill="#cbd5e1"/>' +
      '<circle cx="620" cy="330" r="60" fill="#cbd5e1"/>' +
      '<text x="800" y="760" font-family="sans-serif" font-size="48" fill="#94a3b8" text-anchor="middle">Bild ersetzen</text>' +
      "</svg>",
  );

type BuilderRegistryEntry = {
  key: string;
  name: string;
  defaultProps: BuilderProps;
  render: (props: BuilderProps) => ReactNode;
};

function pickText(value: unknown, fallback: string) {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}


function pickTextList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const list: string[] = [];

  value.forEach((item) => {
    if (typeof item === "string" && item.trim().length > 0) {
      list.push(item.trim());
    }
  });

  return list;
}





function pickFaqItems(value: unknown): FaqItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const items: FaqItem[] = [];

  value.forEach((item, index) => {
    if (typeof item !== "object" || item === null) {
      return;
    }

    const candidate = item as Record<string, unknown>;
    items.push({
      id:
        typeof candidate.id === "string" && candidate.id.length > 0
          ? candidate.id
          : `faq-${index + 1}`,
      question: pickText(candidate.question, `Frage ${index + 1}`),
      answer: pickText(candidate.answer, "Antwort folgt."),
    });
  });

  return items;
}




const BUILTIN_COMPONENTS: BuilderRegistryEntry[] = [
  {
    key: "headline",
    name: "Headline",
    defaultProps: { content: "Neue Headline" },
    render: (props) => (
      <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-6xl">
        {pickText(props.content, "Deine Headline")}
      </h1>
    ),
  },
  {
    key: "subline",
    name: "Subline",
    defaultProps: { content: "Neue Subline" },
    render: (props) => (
      <p className="text-balance text-lg font-medium text-muted-foreground md:text-xl">
        {pickText(props.content, "Deine Subline")}
      </p>
    ),
  },
  {
    key: "text",
    name: "Text",
    defaultProps: { content: "Neuer Textabschnitt." },
    render: (props) => (
      <p className="leading-7 text-foreground/90">
        {pickText(
          props.content,
          "Dies ist ein Textblock. Du kannst den Inhalt im Page Builder anpassen.",
        )}
      </p>
    ),
  },
  {
    key: "image",
    name: "Image",
    defaultProps: {
      src: FALLBACK_IMAGE,
      alt: "Builder image",
    },
    render: (props) => (
      <img
        src={pickText(props.src, FALLBACK_IMAGE)}
        alt={pickText(props.alt, "Builder image")}
        className="h-auto w-full rounded-xl border border-border/60 object-cover"
        loading="lazy"
      />
    ),
  },
  {
    key: "custom_html",
    name: "Custom HTML",
    defaultProps: {
      html: "<section class=\"rounded-xl border border-border bg-card p-4\"><h3 class=\"text-xl font-semibold\">Custom HTML</h3><p class=\"mt-2 text-sm text-muted-foreground\">Bearbeite das HTML im Prop <code>html</code>.</p></section>",
    },
    render: (props) => {
      const resolvedHtml = renderBuilderRuntimeHtml(
        typeof props.html === "string" ? props.html : null,
        props,
      );

      if (!resolvedHtml) {
        return (
          <div className="rounded-lg border border-amber-400/30 bg-amber-100/10 p-4 text-sm text-amber-700">
            Custom HTML ist leer. Setze den Prop <code>html</code>.
          </div>
        );
      }

      return (
        <>
          <div className="builder-html-component" dangerouslySetInnerHTML={{ __html: resolvedHtml }} />
        </>
      );
    },
  },
];

const LANDING_PAGE_1_DEFAULTS = getDefaultLandingPage1Props();

const EXTENDED_COMPONENTS: BuilderRegistryEntry[] = [
  {
    key: "hero_1",
    name: "Hero 1",
    defaultProps: LANDING_PAGE_1_DEFAULTS.hero1 ?? {},
    render: (props) => <Hero1 {...(props as Hero1Props)} />,
  },
  {
    key: "hero_1_withform",
    name: "Hero 1 With Form",
    defaultProps: LANDING_PAGE_1_DEFAULTS.hero1WithForm ?? {},
    render: (props) => <Hero1WithForm {...(props as Hero1WithFormProps)} />,
  },
  {
    key: "hero_2",
    name: "Hero 2",
    defaultProps: {
      id: "pricing",
      label: "Hero 2",
      title: "Struktur statt Zufall.",
      subtitle:
        "Vom ersten Gespräch bis zum Ergebnis: du bekommst einen klaren Ablauf, direkte Rückmeldung und volle Transparenz.",
      highlights: [
        {
          id: "step-1",
          title: "Analyse",
          text: "Klare Standortbestimmung, damit du mit einem präzisen Plan startest.",
        },
        {
          id: "step-2",
          title: "Umsetzung",
          text: "Wöchentliche Anpassungen an Plan, Prioritäten und Ressourcen.",
        },
        {
          id: "step-3",
          title: "Resultate",
          text: "Messbarer Fortschritt mit Fokus auf Qualität und Wirkung.",
        },
      ],
      primaryCtaLabel: "Erstgespräch sichern",
      primaryCtaHref: "/auth/sign-up",
      secondaryCtaLabel: "AGB ansehen",
      secondaryCtaHref: "/agb",
    },
    render: (props) => (
      <Hero2
        id={pickText(props.id, "pricing")}
        label={pickText(props.label, "Hero 2")}
        title={pickText(props.title, "Struktur statt Zufall.")}
        subtitle={pickText(
          props.subtitle,
          "Vom ersten Gespräch bis zum Ergebnis: du bekommst einen klaren Ablauf, direkte Rückmeldung und volle Transparenz.",
        )}
        highlights={
          Array.isArray(props.highlights)
            ? (props.highlights as Hero2Highlight[])
            : undefined
        }
        primaryCtaLabel={pickText(props.primaryCtaLabel, "Erstgespräch sichern")}
        primaryCtaHref={pickText(props.primaryCtaHref, "/auth/sign-up")}
        secondaryCtaLabel={pickText(props.secondaryCtaLabel, "AGB ansehen")}
        secondaryCtaHref={pickText(props.secondaryCtaHref, "/agb")}
      />
    ),
  },
  {
    key: "hero_3",
    name: "Hero 3",
    defaultProps: {
      id: "home",
      badge: "Hero 3",
      title: "Klarer Plan. Starker Look. Null Chaos.",
      subtitle:
        "Ein fokussierter Einstieg für Landing Pages mit starker Bildfläche und klarer CTA-Hierarchie.",
      backgroundImageSrc: "",
      primaryCtaLabel: "Jetzt starten",
      primaryCtaHref: "/contact?key=general",
      secondaryCtaLabel: "Pakete ansehen",
      secondaryCtaHref: "/prices",
    },
    render: (props) => <Hero3 {...(props as Hero3Props)} />,
  },
  {
    key: "hero_4",
    name: "Hero 4",
    defaultProps: {
      id: "home",
      label: "Hero 4",
      title: "Performance startet mit Struktur.",
      subtitle: "Starker Intro-Hero mit KPI-Leiste für schnelle Vertrauenssignale.",
      stats: [
        { id: "hero4-s1", value: "250+", label: "Clients" },
        { id: "hero4-s2", value: "1:1", label: "Support" },
        { id: "hero4-s3", value: "24h", label: "Feedback" },
      ],
      primaryCtaLabel: "Termin sichern",
      primaryCtaHref: "/contact?key=general",
      secondaryCtaLabel: "Mehr erfahren",
      secondaryCtaHref: "#method1",
    },
    render: (props) => <Hero4 {...(props as Hero4Props)} />,
  },
  {
    key: "hero_5",
    name: "Hero 5",
    defaultProps: {
      id: "home",
      label: "Hero 5",
      title: "Mehr Progress. Weniger Reibung.",
      subtitle: "Hero mit klarem Benefit-Stack für direkte Conversion.",
      bullets: [
        "Messbarer Wochenfokus",
        "Echte 1:1 Anpassungen",
        "Planbar in den Alltag integrierbar",
      ],
      primaryCtaLabel: "Jetzt anfragen",
      primaryCtaHref: "/contact?key=general",
      secondaryCtaLabel: "Preise",
      secondaryCtaHref: "/prices",
    },
    render: (props) => <Hero5 {...(props as Hero5Props)} />,
  },
  {
    key: "hero_6",
    name: "Hero 6",
    defaultProps: {
      id: "home",
      pretitle: "Hero 6",
      title: "System statt Zufall im Aufbau.",
      subtitle: "Split Hero mit Content-Panel für Story + CTA in einem Screen.",
      panelTitle: "Weekly Focus Panel",
      panelText: "Check-ins, Plananpassung und Prioritäten in einem klaren Ablauf.",
      panelImageSrc: "",
      primaryCtaLabel: "Strategy Call starten",
      primaryCtaHref: "/contact?key=general",
    },
    render: (props) => <Hero6 {...(props as Hero6Props)} />,
  },
  {
    key: "hero_7",
    name: "Hero 7",
    defaultProps: {
      id: "home",
      badge: "Hero 7",
      title: "Scale deinen Fortschritt mit einem klaren System.",
      subtitle: "Modulare Hero-Variante mit Card-Raster für schnelle Orientierung.",
      cards: [
        { id: "hero7-c1", title: "Analyse", text: "Status klar erfassen und Prioritäten definieren." },
        { id: "hero7-c2", title: "System", text: "Plan, Ressourcen und Zeitachse aus einem Guss." },
        { id: "hero7-c3", title: "Execution", text: "Weekly Anpassung für konstanten, messbaren Progress." },
      ],
      ctaLabel: "Jetzt loslegen",
      ctaHref: "/contact?key=general",
    },
    render: (props) => <Hero7 {...(props as Hero7Props)} />,
  },
  {
    key: "section_heading",
    name: "Section Heading",
    defaultProps: {
      label: "Abschnitt Label",
      title: "Eine starke Überschrift",
      subtitle: "Kurze Erklärung für den Bereich.",
      align: "left",
      titleSize: "lg",
    } satisfies SectionHeadingProps,
    render: (props) => <SectionHeading {...(props as SectionHeadingProps)} />,
  },
  {
    key: "cta_strip",
    name: "CTA Strip",
    defaultProps: {
      text: "Bereit für den nächsten Schritt?",
      buttonLabel: "Jetzt starten",
      buttonHref: "/contact?key=general",
    },
    render: (props) => (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
        <p className="text-lg font-medium">{pickText(props.text, "Bereit für den nächsten Schritt?")}</p>
        <Link
          href={pickText(props.buttonHref, "/contact?key=general")}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {pickText(props.buttonLabel, "Jetzt starten")}
        </Link>
      </div>
    ),
  },
  {
    key: "feature_grid",
    name: "Feature Grid",
    defaultProps: {
      title: "Darum funktioniert es",
      items: [
        "Klare Struktur für Planung und Umsetzung",
        "Direktes Feedback und laufende Anpassung",
        "Messbarer Fortschritt statt Vermutungen",
      ],
    },
    render: (props) => (
      <div className="space-y-4">
        <h3 className="text-2xl font-semibold">{pickText(props.title, "Darum funktioniert es")}</h3>
        <div className="grid gap-3 md:grid-cols-3">
          {pickTextList(props.items).map((item, index) => (
            <article key={`feature-${index + 1}`} className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{item}</p>
            </article>
          ))}
        </div>
      </div>
    ),
  },
  {
    key: "stats_bar",
    name: "Stats Bar",
    defaultProps: {
      items: ["250+ Clients", "98% Weiterempfehlung", "24h Antwortzeit"],
    },
    render: (props) => (
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3">
        {pickTextList(props.items).map((item, index) => (
          <div key={`stat-${index + 1}`} className="text-center">
            <p className="text-lg font-semibold">{item}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    key: "testimonial_quote",
    name: "Testimonial Quote",
    defaultProps: {
      quote: "Die Zusammenarbeit war der Wendepunkt für unser Team.",
      author: "Client Name",
      role: "Kundin",
    },
    render: (props) => (
      <blockquote className="rounded-2xl border border-border bg-card p-6">
        <p className="text-xl leading-relaxed">
          &quot;
          {pickText(props.quote, "Die Zusammenarbeit war der Wendepunkt für unser Team.")}
          &quot;
        </p>
        <footer className="mt-4 text-sm text-muted-foreground">
          {pickText(props.author, "Client Name")} - {pickText(props.role, "Paket Basis")}
        </footer>
      </blockquote>
    ),
  },
  {
    key: "testimonial_grid",
    name: "Testimonial Grid",
    defaultProps: {
      quotes: [
        "Mehr Klarheit im Alltag|Nina",
        "Spürbarer Fortschritt im Projekt|Leon",
        "Top Betreuung und System|Max",
      ],
    },
    render: (props) => (
      <div className="grid gap-3 md:grid-cols-3">
        {pickTextList(props.quotes).map((entry, index) => {
          const [text, author] = entry.split("|");
          return (
            <article key={`quote-${index + 1}`} className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm">
                &quot;{pickText(text, "Starkes Feedback")}&quot;
              </p>
              <p className="mt-3 text-xs text-muted-foreground">{pickText(author, "Client")}</p>
            </article>
          );
        })}
      </div>
    ),
  },
  {
    key: "logo_cloud",
    name: "Logo Cloud",
    defaultProps: {
      logos: ["Marke 1", "Marke 2", "Marke 3", "Marke 4"],
    },
    render: (props) => (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {pickTextList(props.logos).map((logo, index) => (
          <div key={`logo-${index + 1}`} className="rounded-lg border border-border bg-card px-4 py-3 text-center text-sm text-muted-foreground">
            {logo}
          </div>
        ))}
      </div>
    ),
  },
  {
    key: "timeline_simple",
    name: "Timeline Simple",
    defaultProps: {
      title: "So läuft es ab",
      steps: ["Kickoff Analyse", "Plan und Umsetzung", "Wöchentliche Feinjustierung"],
    },
    render: (props) => (
      <div className="space-y-4">
        <h3 className="text-2xl font-semibold">{pickText(props.title, "So läuft es ab")}</h3>
        <ol className="space-y-3">
          {pickTextList(props.steps).map((step, index) => (
            <li key={`timeline-${index + 1}`} className="rounded-lg border border-border bg-card p-4">
              <span className="mr-2 font-semibold text-primary">{index + 1}.</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    ),
  },
  {
    key: "checklist",
    name: "Checklist",
    defaultProps: {
      title: "Das bekommst du",
      items: [
        "Individueller Plan mit klaren Schritten",
        "Alltagstaugliche Routinen",
        "Regelmäßige Check-ins und Anpassungen",
      ],
    },
    render: (props) => (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <h3 className="text-xl font-semibold">{pickText(props.title, "Das bekommst du")}</h3>
        <ul className="space-y-2 text-sm">
          {pickTextList(props.items).map((item, index) => (
            <li key={`check-${index + 1}`} className="flex gap-2">
              <span className="text-primary">-</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    key: "process_steps",
    name: "Process Steps",
    defaultProps: {
      title: "Dein Prozess",
      steps: ["Analyse", "Strategie", "Umsetzung", "Review"],
    },
    render: (props) => (
      <div className="space-y-4">
        <h3 className="text-2xl font-semibold">{pickText(props.title, "Dein Prozess")}</h3>
        <div className="grid gap-3 md:grid-cols-4">
          {pickTextList(props.steps).map((step, index) => (
            <div key={`process-${index + 1}`} className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-primary">Step {index + 1}</p>
              <p className="mt-2 text-sm font-medium">{step}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    key: "faq_compact",
    name: "FAQ Compact",
    defaultProps: {
      title: "Kurz beantwortet",
      questions: [
        "Wie schnell sehe ich Fortschritt?|Ab Woche 2 bis 4 sind die ersten klaren Veränderungen messbar.",
        "Wie oft gibt es Anpassungen?|Wöchentlich und bei Bedarf auch kurzfristig.",
      ],
    },
    render: (props) => (
      <div className="space-y-3">
        <h3 className="text-2xl font-semibold">{pickText(props.title, "Kurz beantwortet")}</h3>
        {pickTextList(props.questions).map((entry, index) => {
          const [question, answer] = entry.split("|");
          return (
            <article key={`faq-compact-${index + 1}`} className="rounded-lg border border-border bg-card p-4">
              <p className="font-medium">{pickText(question, "Frage")}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {pickText(answer, "Antwort folgt.")}
              </p>
            </article>
          );
        })}
      </div>
    ),
  },
  {
    key: "video_embed",
    name: "Video Embed",
    // No default embed URL. The old default hotlinked a YouTube video,
    // i.e. a third-party request on every page that used the component untouched.
    defaultProps: {
      title: "Video",
      src: "",
    },
    render: (props) => {
      const src = pickText(props.src, "");
      return (
        <div className="space-y-3">
          <h3 className="text-2xl font-semibold">{pickText(props.title, "Video")}</h3>
          <div className="aspect-video overflow-hidden rounded-xl border border-border">
            {src ? (
              <iframe
                src={src}
                title={pickText(props.title, "Video")}
                className="h-full w-full"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <p className="flex h-full w-full items-center justify-center bg-muted p-4 text-center text-sm text-muted-foreground">
                Embed-URL im Prop <code>src</code> setzen.
              </p>
            )}
          </div>
        </div>
      );
    },
  },
  {
    key: "gallery_masonry",
    name: "Gallery Masonry",
    defaultProps: {
      images: [FALLBACK_IMAGE, FALLBACK_IMAGE, FALLBACK_IMAGE, FALLBACK_IMAGE],
    },
    render: (props) => (
      <div className="grid gap-3 sm:grid-cols-2">
        {pickTextList(props.images).map((src, index) => (
          <img
            key={`gallery-${index + 1}`}
            src={src}
            alt={`Gallery ${index + 1}`}
            className={cn(
              "h-full w-full rounded-xl border border-border object-cover",
              index % 3 === 0 ? "sm:row-span-2" : "",
            )}
            loading="lazy"
          />
        ))}
      </div>
    ),
  },
  {
    key: "newsletter_inline",
    name: "Newsletter Inline",
    defaultProps: {
      title: "Newsletter",
      subtitle: "Tipps direkt in dein Postfach.",
      ctaLabel: "Anmelden",
      ctaHref: "/contact?key=newsletter1",
    },
    render: (props) => (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5">
        <div>
          <p className="text-lg font-semibold">{pickText(props.title, "Newsletter")}</p>
          <p className="text-sm text-muted-foreground">
            {pickText(props.subtitle, "Tipps direkt in dein Postfach.")}
          </p>
        </div>
        <Link
          href={pickText(props.ctaHref, "/contact?key=newsletter1")}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {pickText(props.ctaLabel, "Anmelden")}
        </Link>
      </div>
    ),
  },
  {
    key: "social_links",
    name: "Social Links",
    defaultProps: {
      links: [
        "LinkedIn|https://example.com",
        "YouTube|https://example.com",
        "TikTok|https://example.com",
      ],
    },
    render: (props) => (
      <div className="flex flex-wrap gap-2">
        {pickTextList(props.links).map((entry, index) => {
          const [label, href] = entry.split("|");
          return (
            <Link
              key={`social-${index + 1}`}
              href={pickText(href, "#")}
              className="rounded-md border border-border px-3 py-2 text-sm hover:bg-accent"
            >
              {pickText(label, "Social")}
            </Link>
          );
        })}
      </div>
    ),
  },
  {
    key: "contact_cta_card",
    name: "Contact CTA Card",
    defaultProps: {
      title: "Lass uns starten",
      text: "Schick mir deine Anfrage und wir planen den ersten Schritt.",
      buttonLabel: "Kontakt aufnehmen",
      buttonHref: "/contact?key=general",
    },
    render: (props) => (
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="text-2xl font-semibold">{pickText(props.title, "Lass uns starten")}</h3>
        <p className="mt-3 text-sm text-muted-foreground">
          {pickText(
            props.text,
            "Schick mir deine Anfrage und wir planen den ersten Schritt.",
          )}
        </p>
        <Link
          href={pickText(props.buttonHref, "/contact?key=general")}
          className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {pickText(props.buttonLabel, "Kontakt aufnehmen")}
        </Link>
      </div>
    ),
  },
  {
    key: "divider_spacer",
    name: "Divider Spacer",
    defaultProps: {
      label: "Neue Sektion",
      height: 32,
    },
    render: (props) => (
      <div className="space-y-2">
        <div className="h-px w-full bg-border" />
        <p className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {pickText(props.label, "Neue Sektion")}
        </p>
        <div style={{ height: `${typeof props.height === "number" ? props.height : 32}px` }} />
      </div>
    ),
  },
  {
    key: "metric_cards",
    name: "Metric Cards",
    defaultProps: {
      metrics: ["+32% Output in 12 Wochen", "+25% Effizienz", "4.8/5 Bewertung"],
    },
    render: (props) => (
      <div className="grid gap-3 md:grid-cols-3">
        {pickTextList(props.metrics).map((metric, index) => (
          <div key={`metric-${index + 1}`} className="rounded-xl border border-border bg-card p-4 text-center">
            <p className="text-lg font-semibold">{metric}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    key: "split_content",
    name: "Split Content",
    defaultProps: {
      title: "Text und Bild kombiniert",
      text: "Nutze dieses Layout für eine klare Botschaft mit visuellem Fokus.",
      imageSrc: FALLBACK_IMAGE,
      imageAlt: "Split content image",
    },
    render: (props) => (
      <div className="grid items-center gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-2xl font-semibold">{pickText(props.title, "Text und Bild kombiniert")}</h3>
          <p className="text-sm text-muted-foreground">
            {pickText(
              props.text,
              "Nutze dieses Layout für eine klare Botschaft mit visuellem Fokus.",
            )}
          </p>
        </div>
        <img
          src={pickText(props.imageSrc, FALLBACK_IMAGE)}
          alt={pickText(props.imageAlt, "Split content image")}
          className="h-full w-full rounded-xl border border-border object-cover"
          loading="lazy"
        />
      </div>
    ),
  },
  {
    key: "mini_blog_cards",
    name: "Mini Blog Cards",
    defaultProps: {
      posts: [
        "Mehr Energie im Alltag|3 konkrete Schritte für diese Woche",
        "Aufgaben richtig planen|So triffst du dein Ziel ohne Stress",
        "Prozesse effizient gestalten|Weniger Aufwand, mehr Ergebnis",
      ],
    },
    render: (props) => (
      <div className="grid gap-3 md:grid-cols-3">
        {pickTextList(props.posts).map((post, index) => {
          const [title, teaser] = post.split("|");
          return (
            <article key={`post-${index + 1}`} className="rounded-xl border border-border bg-card p-4">
              <h4 className="font-medium">{pickText(title, "Blog Titel")}</h4>
              <p className="mt-2 text-sm text-muted-foreground">
                {pickText(teaser, "Kurzer Teasertext")}
              </p>
            </article>
          );
        })}
      </div>
    ),
  },
  {
    key: "simple_map_card",
    name: "Simple Map Card",
    defaultProps: {
      title: "Standort",
      address: "Musterstraße 1, 12345 Musterstadt",
      mapUrl: "https://maps.google.com",
      buttonLabel: "Route planen",
    },
    render: (props) => (
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="text-xl font-semibold">{pickText(props.title, "Standort")}</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {pickText(props.address, "Musterstraße 1, 12345 Musterstadt")}
        </p>
        <Link
          href={pickText(props.mapUrl, "https://maps.google.com")}
          className="mt-4 inline-flex rounded-md border border-border px-4 py-2 text-sm hover:bg-accent"
        >
          {pickText(props.buttonLabel, "Route planen")}
        </Link>
      </div>
    ),
  },
  {
    key: "announcement_bar",
    name: "Announcement Bar",
    defaultProps: {
      text: "Neue Plätze für April sind frei.",
      linkLabel: "Jetzt anfragen",
      linkHref: "/contact?key=general",
    },
    render: (props) => (
      <div className="rounded-md border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
        <span>{pickText(props.text, "Neue Plätze für April sind frei.")}</span>{" "}
        <Link href={pickText(props.linkHref, "/contact?key=general")} className="underline underline-offset-4">
          {pickText(props.linkLabel, "Jetzt anfragen")}
        </Link>
      </div>
    ),
  },
  {
    key: "contact_form_view_1",
    name: "Contact Form View 1",
    defaultProps: {
      formKey: "landing_contact",
      fallbackTitle: "Schreib mir eine Nachricht",
      fallbackDescription: "Ich melde mich schnell bei dir zurück.",
      theme: "sage",
      enableMultiStep: true,
      fieldsPerStep: 8,
      multiStepMinFields: 12,
    },
    render: (props) => <ContactFormView1 {...(props as ContactFormView1Props)} />,
  },
  {
    key: "contact_section_1",
    name: "Contact Section 1",
    defaultProps: LANDING_PAGE_1_DEFAULTS.contactSection1 ?? {},
    render: (props) => <ContactSection1 {...(props as ContactSection1Props)} />,
  },
  {
    key: "faq_1",
    name: "FAQ 1",
    defaultProps: {
      label: "FAQ",
      title: "Haufige Fragen",
      subtitle: "Kurz und klar beantwortet.",
      items: [
        {
          id: "faq-1",
          question: "Wie schnell sehe ich erste Ergebnisse?",
          answer:
            "Die meisten merken in den ersten Wochen mehr Struktur, bessere Energie und messbare Fortschritte.",
        },
        {
          id: "faq-2",
          question: "Ist das Angebot auch fur Einsteiger geeignet?",
          answer:
            "Ja. Der Plan wird an dein aktuelles Level angepasst und bleibt alltagstauglich.",
        },
        {
          id: "faq-3",
          question: "Wie lauft der Support ab?",
          answer:
            "Du bekommst direkten Kontakt, regelmäßige Check-ins und Anpassungen statt Standard-Vorlagen.",
        },
      ],
    },
    render: (props) => (
      <Faq1
        label={pickText(props.label, "FAQ")}
        title={pickText(props.title, "Haufige Fragen")}
        subtitle={pickText(props.subtitle, "Kurz und klar beantwortet.")}
        items={pickFaqItems(props.items)}
      />
    ),
  },
  {
    key: "content_block_1",
    name: "Content Block",
    defaultProps: {},
    render: (props) => (
      <ContentBlock1
        label={pickText(props.label, "")}
        title={pickText(props.title, "")}
        subtitle={pickText(props.subtitle, "")}
        body={pickText(props.body, "")}
        alignment={pickText(props.alignment, "") as "left" | "center" | undefined}
        maxWidth={pickText(props.maxWidth, "") as "sm" | "md" | "lg" | "xl" | undefined}
      />
    ),
  },
  {
    key: "image_text_split_1",
    name: "Image Text Split",
    defaultProps: {},
    render: (props) => (
      <ImageTextSplit1
        label={pickText(props.label, "")}
        title={pickText(props.title, "")}
        subtitle={pickText(props.subtitle, "")}
        body={pickText(props.body, "")}
        imageSrc={pickText(props.imageSrc, "")}
        imageAlt={pickText(props.imageAlt, "")}
        imagePosition={pickText(props.imagePosition, "") as "left" | "right" | undefined}
        primaryCtaLabel={pickText(props.primaryCtaLabel, "")}
        primaryCtaHref={pickText(props.primaryCtaHref, "")}
        features={pickTextList(props.features)}
      />
    ),
  },
  {
    key: "countdown_timer_1",
    name: "Countdown Timer",
    defaultProps: {},
    render: (props) => (
      <CountdownTimer1
        label={pickText(props.label, "")}
        title={pickText(props.title, "")}
        subtitle={pickText(props.subtitle, "")}
        targetDate={pickText(props.targetDate, "")}
        expiredMessage={pickText(props.expiredMessage, "")}
        ctaLabel={pickText(props.ctaLabel, "")}
        ctaHref={pickText(props.ctaHref, "")}
      />
    ),
  },
  {
    key: "text_with_image_cards_1",
    name: "Text With Image Cards",
    defaultProps: {},
    render: (props) => (
      <TextWithImageCards1
        label={pickText(props.label, "")}
        title={pickText(props.title, "")}
        subtitle={pickText(props.subtitle, "")}
        items={Array.isArray(props.items) ? props.items as [] : []}
      />
    ),
  },
  {
    key: "divider_section_1",
    name: "Divider Section",
    defaultProps: { style: "line", height: "md" },
    render: (props) => (
      <DividerSection1
        style={pickText(props.style, "line") as "line" | "dots" | "gradient" | "space"}
        height={pickText(props.height, "md") as "sm" | "md" | "lg"}
        label={pickText(props.label, "")}
      />
    ),
  },
  {
    key: "event_list_view_1",
    name: "Event List View",
    defaultProps: {},
    render: (props) => (
      <EventListView1
        label={pickText(props.label, "")}
        title={pickText(props.title, "")}
        subtitle={pickText(props.subtitle, "")}
        events={Array.isArray(props.events) ? props.events as [] : []}
      />
    ),
  },
  {
    key: "card_grid_1",
    name: "Card Grid",
    defaultProps: {
      label: "Leistungen",
      title: "Was ich anbiete",
      subtitle: "Präzise, individuell und auf Ergebnisse ausgerichtet.",
      columns: 3,
      variant: "default",
      headerAlign: "center",
      gap: "md",
      items: [
        { id: "cg-1", icon: "🎯", title: "Klare Struktur", description: "Kein Raten, kein Zufall. Dein Plan ist individuell und messbar.", features: ["Wöchentliche Check-ins", "Angepasste Progression"] },
        { id: "cg-2", icon: "💪", title: "Maximale Ergebnisse", description: "Basierend auf Erfahrung, nicht auf Trends.", features: ["Evidenzbasiertes Vorgehen", "Prozessoptimierung"], highlighted: true },
        { id: "cg-3", icon: "🧠", title: "Mentale Stärke", description: "Jede Veränderung beginnt im Kopf.", features: ["Mentale Begleitung", "Gewohnheitsaufbau"] },
      ],
    },
    render: (props) => (
      <CardGrid1
        label={pickText(props.label, "")}
        title={pickText(props.title, "")}
        subtitle={pickText(props.subtitle, "")}
        headerAlign={pickText(props.headerAlign, "center") as "left" | "center" | "right"}
        items={Array.isArray(props.items) ? props.items as CardGridItem[] : undefined}
        columns={typeof props.columns === "number" ? props.columns as 2 | 3 | 4 : 3}
        variant={pickText(props.variant, "default") as "default" | "bordered" | "elevated"}
        gap={pickText(props.gap, "md") as "sm" | "md" | "lg"}
      />
    ),
  },
];


/**
 * Components that ship a renderer but were missing from the registry, so the
 * picker offered them and the published page rendered
 * "Komponente <key> ist nicht registriert." instead. defaultProps stay empty
 * here: the seeded `components.default_props` row is the source of truth for
 * these, and duplicating it would give the editor and the page two answers.
 */
const RECOVERED_COMPONENTS: BuilderRegistryEntry[] = [
  {
    key: "before_after_1",
    name: "Before After 1",
    defaultProps: {},
    render: (props) => <BeforeAfter1 {...(props as BeforeAfterProps)} />,
  },
  {
    key: "before_after_grid_1",
    name: "Before After Grid 1",
    defaultProps: {},
    render: (props) => <BeforeAfterGrid1 {...(props as React.ComponentProps<typeof BeforeAfterGrid1>)} />,
  },
  {
    key: "coach_intro_1",
    name: "Coach Intro 1",
    defaultProps: {},
    render: (props) => <CoachIntro1 {...(props as CoachIntro1Props)} />,
  },
  {
    key: "app_showcase_1",
    name: "App Showcase 1",
    defaultProps: {},
    render: (props) => <AppShowcase1 {...(props as AppShowcase1Props)} />,
  },
  {
    key: "audience_segments_1",
    name: "Audience Segments 1",
    defaultProps: {},
    render: (props) => <AudienceSegments1 {...(props as AudienceSegments1Props)} />,
  },
  {
    key: "cv_timeline_1",
    name: "Cv Timeline 1",
    defaultProps: {},
    render: (props) => <CvTimeline1 {...(props as React.ComponentProps<typeof CvTimeline1>)} />,
  },
  {
    key: "fixed_section_jump",
    name: "Fixed Section Jump",
    defaultProps: {},
    render: (props) => <FixedSectionJump {...(props as FixedSectionJumpProps)} />,
  },
  {
    key: "instagram_grid_1",
    name: "Instagram Grid 1",
    defaultProps: {},
    render: (props) => <InstagramGrid1 {...(props as InstagramGrid1Props)} />,
  },
  {
    key: "kpi_grid_1",
    name: "Kpi Grid 1",
    defaultProps: {},
    render: (props) => <KpiGrid1 {...(props as React.ComponentProps<typeof KpiGrid1>)} />,
  },
  {
    key: "method_1",
    name: "Method 1",
    defaultProps: {},
    render: (props) => <Method1 {...(props as React.ComponentProps<typeof Method1>)} />,
  },
  {
    key: "our_customers",
    name: "Our Customers",
    defaultProps: {},
    render: (props) => <OurCustomers {...(props as React.ComponentProps<typeof OurCustomers>)} />,
  },
  {
    key: "partners_strip_1",
    name: "Partners Strip 1",
    defaultProps: {},
    render: (props) => <PartnersStrip1 {...(props as PartnersStrip1Props)} />,
  },
  {
    key: "publications_1",
    name: "Publications 1",
    defaultProps: {},
    render: (props) => <Publications1 {...(props as Publications1Props)} />,
  },
  {
    key: "scroll_progress_widget",
    name: "Scroll Progress Widget",
    defaultProps: {},
    render: (props) => <ScrollProgressWidget {...(props as ScrollProgressWidgetProps)} />,
  },
  {
    key: "video_playlist_1",
    name: "Video Playlist 1",
    defaultProps: {},
    render: (props) => <VideoPlaylist1 {...(props as VideoPlaylist1Props)} />,
  },
];

const BUILDER_REGISTRY = [...BUILTIN_COMPONENTS, ...EXTENDED_COMPONENTS, ...LIBRARY_COMPONENTS, ...RECOVERED_COMPONENTS];
const BUILDER_REGISTRY_MAP = new Map(
  BUILDER_REGISTRY.map((entry) => [entry.key, entry]),
);

function cloneProps(input: BuilderProps) {
  return { ...input };
}

export function getBuilderRegistryEntries() {
  return BUILDER_REGISTRY.map((entry) => ({
    ...entry,
    defaultProps: cloneProps(entry.defaultProps),
  }));
}

export function getBuilderRegistryKeys() {
  return BUILDER_REGISTRY.map((entry) => entry.key);
}

export function getBuilderRegistryName(key: string) {
  return BUILDER_REGISTRY_MAP.get(key)?.name ?? key;
}

export function getDefaultPropsForBuilderComponent(key: string) {
  return cloneProps(BUILDER_REGISTRY_MAP.get(key)?.defaultProps ?? {});
}

export function renderBuilderComponent(
  componentKey: string,
  props: BuilderProps = {},
  options?: {
    templateHtml?: string | null;
  },
) {
  const entry = BUILDER_REGISTRY_MAP.get(componentKey);

  if (entry) {
    return entry.render({
      ...entry.defaultProps,
      ...(props ?? {}),
    });
  }

  const templateHtml = renderBuilderRuntimeHtml(options?.templateHtml ?? null, props);

  if (templateHtml) {
    const runtimeClassName = getPropsClassName(props);

    return (
      <>
        <div
          className={cn("builder-html-component", runtimeClassName || undefined)}
          dangerouslySetInnerHTML={{ __html: templateHtml }}
        />
      </>
    );
  }

  return (
    <div className="rounded-lg border border-amber-400/30 bg-amber-100/10 p-4 text-sm text-amber-700">
      Komponente <code>{componentKey}</code> ist nicht registriert.
    </div>
  );
}
