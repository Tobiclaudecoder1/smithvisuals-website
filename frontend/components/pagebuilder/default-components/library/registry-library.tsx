import type { ReactNode } from "react";
import AnimatedCtaWave1, { type AnimatedCtaWave1Props } from "@/components/pagebuilder/default-components/library/animated-cta-wave-1";
import AnimatedFeatureCardsHover1, { type AnimatedFeatureCardsHover1Props } from "@/components/pagebuilder/default-components/library/animated-feature-cards-hover-1";
import AnimatedGalleryParallax1, { type AnimatedGalleryParallax1Props } from "@/components/pagebuilder/default-components/library/animated-gallery-parallax-1";
import AnimatedHeroOrbit1, { type AnimatedHeroOrbit1Props } from "@/components/pagebuilder/default-components/library/animated-hero-orbit-1";
import AnimatedKpiCounterStyle1, { type AnimatedKpiCounterStyle1Props } from "@/components/pagebuilder/default-components/library/animated-kpi-counter-style-1";
import AnimatedStepsGlow1, { type AnimatedStepsGlow1Props } from "@/components/pagebuilder/default-components/library/animated-steps-glow-1";
import BlogTeaserGrid1, { type BlogTeaserGrid1Props } from "@/components/pagebuilder/default-components/library/blog-teaser-grid-1";
import ContactCardMap1, { type ContactCardMap1Props } from "@/components/pagebuilder/default-components/library/contact-card-map-1";
import CtaBannerGlass1, { type CtaBannerGlass1Props } from "@/components/pagebuilder/default-components/library/cta-banner-glass-1";
import FaqSplit1, { type FaqSplit1Props } from "@/components/pagebuilder/default-components/library/faq-split-1";
import FeatureBento1, { type FeatureBento1Props } from "@/components/pagebuilder/default-components/library/feature-bento-1";
import GalleryGridModern1, { type GalleryGridModern1Props } from "@/components/pagebuilder/default-components/library/gallery-grid-modern-1";
import ProcessTimelineCards1, { type ProcessTimelineCards1Props } from "@/components/pagebuilder/default-components/library/process-timeline-cards-1";
import QuoteSpotlight1, { type QuoteSpotlight1Props } from "@/components/pagebuilder/default-components/library/quote-spotlight-1";
import ServicesGrid1, { type ServicesGrid1Props } from "@/components/pagebuilder/default-components/library/services-grid-1";
import StepsZigzag1, { type StepsZigzag1Props } from "@/components/pagebuilder/default-components/library/steps-zigzag-1";
import TeamShowcase1, { type TeamShowcase1Props } from "@/components/pagebuilder/default-components/library/team-showcase-1";
import PdfDownloadList1, { type PdfDownloadList1Props } from "@/components/pagebuilder/default-components/library/pdf-download-list-1";
import PageSlimHero1, { type PageSlimHero1Props } from "@/components/pagebuilder/default-components/library/page-slim-hero-1";

type RegistryProps = Record<string, unknown>;

export type LibraryRegistryEntry = {
  key: string;
  name: string;
  defaultProps: RegistryProps;
  render: (props: RegistryProps) => ReactNode;
};

export const LIBRARY_COMPONENTS: LibraryRegistryEntry[] = [
  {
    key: "feature_bento_1",
    name: "Feature Bento 1",
    defaultProps: {
      label: "Features",
      title: "Ein modernes Setup für messbaren Progress.",
      subtitle: "Bento-Layout mit klaren Karten für starke Scannability.",
      items: [
        { id: "f1", title: "Smart Tracking", text: "Check-ins, Kennzahlen und Updates in einem System.", badge: "Core" },
        { id: "f2", title: "Fast Feedback", text: "Direkte Anpassungen statt Wartezeiten.", badge: "24h" },
      ],
    },
    render: (props) => <FeatureBento1 {...(props as FeatureBento1Props)} />,
  },
  {
    key: "services_grid_1",
    name: "Services Grid 1",
    defaultProps: {
      title: "Services, die Ergebnisse liefern.",
      subtitle: "Klare Module, kombinierbar nach Ziel und Startpunkt.",
      services: [
        { id: "s1", name: "Strategie", description: "Individuelle Steuerung von Zielen, Ressourcen und Terminen." },
        { id: "s2", name: "Umsetzung", description: "Ergebnisse verbessern ohne unnötige Komplexität." },
      ],
    },
    render: (props) => <ServicesGrid1 {...(props as ServicesGrid1Props)} />,
  },
  {
    key: "team_showcase_1",
    name: "Team Showcase 1",
    defaultProps: {
      title: "Ein Team, ein System, klare Standards.",
      subtitle: "Nahbar, kompetent und schnell in der Umsetzung.",
      members: [
        { id: "m1", name: "Team Member 1", role: "Role", imageSrc: "" },
        { id: "m2", name: "Team Member 2", role: "Role", imageSrc: "" },
      ],
    },
    render: (props) => <TeamShowcase1 {...(props as TeamShowcase1Props)} />,
  },
  {
    key: "cta_banner_glass_1",
    name: "CTA Banner Glass 1",
    defaultProps: {
      title: "Bereit für dein nächstes Level?",
      subtitle: "Starte mit einem klaren Blueprint statt Trial-and-Error.",
      ctaLabel: "Jetzt Erstgespräch sichern",
      ctaHref: "/contact?key=general",
    },
    render: (props) => <CtaBannerGlass1 {...(props as CtaBannerGlass1Props)} />,
  },
  {
    key: "steps_zigzag_1",
    name: "Steps Zigzag 1",
    defaultProps: {
      title: "Vom Start bis zum Ergebnis.",
      steps: [
        { id: "z1", title: "Analyse", text: "Status, Ziele und Hebel sauber aufsetzen." },
        { id: "z2", title: "Blueprint", text: "Passendes System für deinen Ablauf." },
      ],
    },
    render: (props) => <StepsZigzag1 {...(props as StepsZigzag1Props)} />,
  },
  {
    key: "blog_teaser_grid_1",
    name: "Blog Teaser Grid 1",
    defaultProps: {
      title: "Fresh Insights",
      posts: [
        { id: "b1", title: "Mehr Energie im Alltag", teaser: "3 konkrete Stellschrauben für diese Woche.", href: "/blog" },
        { id: "b2", title: "Planung ohne Stress", teaser: "So triffst du dein Ziel einfacher.", href: "/blog" },
      ],
    },
    render: (props) => <BlogTeaserGrid1 {...(props as BlogTeaserGrid1Props)} />,
  },
  {
    key: "faq_split_1",
    name: "FAQ Split 1",
    defaultProps: {
      title: "Fragen, die oft kommen.",
      intro: "Kurz, konkret und ohne Marketing-Sprech.",
      items: [
        { id: "q1", question: "Wie schnell starten wir?", answer: "In der Regel innerhalb weniger Tage nach dem Kickoff." },
        { id: "q2", question: "Ist das für Einsteiger geeignet?", answer: "Ja, das System wird auf dein Niveau skaliert." },
      ],
    },
    render: (props) => <FaqSplit1 {...(props as FaqSplit1Props)} />,
  },
  {
    key: "contact_card_map_1",
    name: "Contact Card Map 1",
    defaultProps: {
      title: "Visit or connect digitally.",
      address: "Musterstraße 1, 12345 Musterstadt",
      hours: "Mo-Fr 08:00-20:00",
      mapHref: "https://maps.google.com",
      ctaLabel: "Kontakt starten",
      ctaHref: "/contact?key=general",
    },
    render: (props) => <ContactCardMap1 {...(props as ContactCardMap1Props)} />,
  },
  {
    key: "process_timeline_cards_1",
    name: "Process Timeline Cards 1",
    defaultProps: {
      title: "Roadmap für nachhaltige Resultate.",
      items: [
        { id: "p1", phase: "Woche 1", text: "Kickoff, Analyse und Zieldefinition." },
        { id: "p2", phase: "Woche 2-4", text: "System aufsetzen und Routinen stabilisieren." },
      ],
    },
    render: (props) => <ProcessTimelineCards1 {...(props as ProcessTimelineCards1Props)} />,
  },
  {
    key: "gallery_grid_modern_1",
    name: "Gallery Grid Modern 1",
    defaultProps: {
      title: "Visual Proof",
      images: [],
    },
    render: (props) => <GalleryGridModern1 {...(props as GalleryGridModern1Props)} />,
  },
  {
    key: "quote_spotlight_1",
    name: "Quote Spotlight 1",
    defaultProps: {
      quote: "Das war das erste System, das ich ohne Reibung in meinen Alltag bringen konnte.",
      person: "Nina K.",
      role: "Client",
    },
    render: (props) => <QuoteSpotlight1 {...(props as QuoteSpotlight1Props)} />,
  },
  {
    key: "animated_hero_orbit_1",
    name: "Animated Hero Orbit 1",
    defaultProps: {
      title: "Performance without chaos.",
      subtitle: "Animated hero mit Orbit-Glow und starker CTA-Achse.",
      ctaLabel: "Jetzt starten",
      ctaHref: "/contact?key=general",
    },
    render: (props) => <AnimatedHeroOrbit1 {...(props as AnimatedHeroOrbit1Props)} />,
  },
  {
    key: "animated_kpi_counter_style_1",
    name: "Animated KPI Counter Style 1",
    defaultProps: {
      items: [
        { id: "ak1", value: "+37%", label: "Effizienz" },
        { id: "ak2", value: "-18%", label: "Kosten" },
      ],
    },
    render: (props) => <AnimatedKpiCounterStyle1 {...(props as AnimatedKpiCounterStyle1Props)} />,
  },
  {
    key: "animated_cta_wave_1",
    name: "Animated CTA Wave 1",
    defaultProps: {
      title: "Let's build your next chapter.",
      text: "Wave-Animation im Hintergrund, Fokus auf den Call-to-Action.",
      ctaLabel: "Termin sichern",
      ctaHref: "/contact?key=general",
    },
    render: (props) => <AnimatedCtaWave1 {...(props as AnimatedCtaWave1Props)} />,
  },
  {
    key: "animated_feature_cards_hover_1",
    name: "Animated Feature Cards Hover 1",
    defaultProps: {
      items: [
        { id: "af1", title: "Adaptive Plan", text: "System passt sich deinem Alltag an." },
        { id: "af2", title: "Clear Inputs", text: "Du weißt jeden Tag exakt was zu tun ist." },
      ],
    },
    render: (props) => <AnimatedFeatureCardsHover1 {...(props as AnimatedFeatureCardsHover1Props)} />,
  },
  {
    key: "animated_steps_glow_1",
    name: "Animated Steps Glow 1",
    defaultProps: {
      steps: ["Audit", "Setup", "Execution", "Optimization"],
    },
    render: (props) => <AnimatedStepsGlow1 {...(props as AnimatedStepsGlow1Props)} />,
  },
  {
    key: "animated_gallery_parallax_1",
    name: "Animated Gallery Parallax 1",
    defaultProps: {
      images: [],
    },
    render: (props) => <AnimatedGalleryParallax1 {...(props as AnimatedGalleryParallax1Props)} />,
  },
  {
    key: "pdf_download_list",
    name: "PDF Download List 1",
    defaultProps: {
      title: "Dokumente & Downloads",
      documents: [
        { id: "doc-1", name: "Satzung", description: "Aktuelle Satzung des Vereins.", fileUrl: "", type: "PDF" },
        { id: "doc-2", name: "Ordnung", description: "Regelwerk und Kriterien.", fileUrl: "", type: "PDF" },
        { id: "doc-3", name: "Datenschutzerklarung", description: "Informationen zur Verarbeitung personenbezogener Daten.", fileUrl: "", type: "PDF" },
      ],
    },
    render: (props) => <PdfDownloadList1 {...(props as PdfDownloadList1Props)} />,
  },
  {
    key: "page_slim_hero_1",
    name: "Page Slim Hero 1",
    defaultProps: {
      title: "Page Title",
      subtitle: "A short subtitle describing the page.",
      height: "md",
      align: "left",
    },
    render: (props) => <PageSlimHero1 {...(props as PageSlimHero1Props)} />,
  },
];
