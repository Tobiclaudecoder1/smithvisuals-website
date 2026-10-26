import KpiGrid1 from "@/components/pagebuilder/default-components/kpi-grid-1";
import CoachIntro1, {
  type CoachIntro1Props,
} from "@/components/pagebuilder/default-components/coach-intro-1";
import Method1 from "@/components/pagebuilder/default-components/method-1";
import AppShowcase1, {
  type AppShowcase1Props,
} from "@/components/pagebuilder/default-components/app-showcase-1";
import AudienceSegments1, {
  type AudienceSegments1Props,
} from "@/components/pagebuilder/default-components/audience-segments-1";
import InstagramGrid1, {
  type InstagramGrid1Props,
} from "@/components/pagebuilder/default-components/instagram-grid-1";
import VideoPlaylist1, {
  type VideoPlaylist1Props,
} from "@/components/pagebuilder/default-components/video-playlist-1";
import Publications1, {
  type Publications1Props,
} from "@/components/pagebuilder/default-components/publications-1";
import OurCustomers from "@/components/pagebuilder/default-components/our-customers";
import ContactSection1, {
  type ContactSection1Props,
} from "@/components/pagebuilder/default-components/contact-section-1";
import PartnersStrip1, { type PartnersStrip1Props } from "@/components/pagebuilder/default-components/partners-strip-1";
import Hero1, { type Hero1Props } from "../hero/hero1";
import { type Hero1WithFormProps } from "../hero/hero1-withform";
import { type Hero2Props } from "../hero/hero2";
import { type ComponentProps } from "react";
import {
  type Newsletter1Props,
} from "@/components/pagebuilder/default-components/newsletter1";
import Faq1 from "@/components/pagebuilder/default-components/faq-1";
import BeforeAfterGrid1 from "@/components/pagebuilder/default-components/before-after-grid-1";
import CvTimeline1 from "@/components/pagebuilder/default-components/cv-timeline-1";
import FixedSectionJump from "@/components/pagebuilder/default-components/fixed-section-jump";
import ScrollProgressWidget from "@/components/pagebuilder/default-components/scroll-progress-widget";
import { DEFAULT_CUSTOMERS } from "@/components/pagebuilder/default-components/shared/default-customers";

const landingCustomers = DEFAULT_CUSTOMERS;
const showPhotoGridSection = true;

const basePartnerItems = [
  { id: "partner-1", name: "Partner A", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-2", name: "Partner B", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-3", name: "Partner C", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-4", name: "Partner D", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
] satisfies NonNullable<PartnersStrip1Props["items"]>;

const landingPartnerItems = basePartnerItems;

const landingBeforeAfterItems = [
  {
    id: "before-after-1",
    title: "Projekt A - 12 Wochen",
    subtitle: "Klarer Plan mit messbarem Fortschritt.",
    beforeImageSrc: "",
    afterImageSrc: "",
    beforeLabel: "Start",
    afterLabel: "Woche 12",
    beforeMetrics: ["Kennzahl A"],
    afterMetrics: ["Kennzahl B"],
    feedbackText: "In 12 Wochen sichtbarer Fortschritt, mit klarem Plan und stabilem Rhythmus.",
    ctaLabel: "Paket anfragen",
    ctaHref: "/contact",
  },
  {
    id: "before-after-2",
    title: "Projekt B",
    subtitle: "Mehr Ergebnis und stabile Routine im Alltag.",
    beforeImageSrc: "",
    afterImageSrc: "",
    beforeLabel: "Vorher",
    afterLabel: "Nachher",
    beforeMetrics: ["Kennzahl A"],
    afterMetrics: ["Kennzahl B"],
    feedbackText: "Bessere Ergebnisse, mehr Leistung und langfristig haltbare Routine.",
    ctaLabel: "Mehr erfahren",
    ctaHref: "/contact",
  },
  {
    id: "before-after-3",
    title: "Projekt C",
    subtitle: "Feintuning für maximale Ergebnisse.",
    beforeImageSrc: "",
    afterImageSrc: "",
    beforeLabel: "Start",
    afterLabel: "Ziel",
    beforeMetrics: ["Kennzahl A"],
    afterMetrics: ["Kennzahl B"],
    feedbackText: "Gezieltes Feintuning, damit Ergebnis und Performance punktgenau sitzen.",
    ctaLabel: "Mehr erfahren",
    ctaHref: "/contact",
  },
];

const landingCvProfile = {
  name: "Team Mitglied",
  role: "Team & Beratung",
  imageSrc: "",
  intro: "Fachwissen und Praxiserfahrung kombiniert zu einem klaren System.",
  badge: "",
  ctaLabel: "Erstgespräch sichern",
  ctaHref: "/contact",
};

const landingCvItems = [
  {
    id: "landing-cv-1",
    period: "2026",
    title: "Weiterbildung (laufend)",
    organization: "Akademische Weiterbildung",
    description: "Vertiefung in Methodik, Beratung und Praxistransfer.",
    tags: ["Weiterbildung", "Beratung"],
  },
  {
    id: "landing-cv-2",
    period: "2024",
    title: "Fachqualifikation",
    organization: "Ausbildung",
    description: "Fokus auf Diagnostik und Beratungspraxis.",
    tags: ["Fachwissen", "Diagnostik"],
  },
  {
    id: "landing-cv-3",
    period: "2021",
    title: "Grundausbildung",
    organization: "Ausbildung",
    description: "Fundament in Planung und Praxis.",
    tags: ["Grundlagen", "Planung"],
  },
  {
    id: "landing-cv-4",
    period: "2016-2023",
    title: "Praxiserfahrung",
    organization: "Berufserfahrung",
    description: "Mehrjährige Praxiserfahrung in der Beratung.",
    tags: ["Praxis", "Beratung"],
  },
];

const landingAppFeatures = [
  "Alle Infos zentral in einer App",
  "Fortschritt auf einen Blick",
  "Direkter Austausch mit klaren To-dos",
  "Weniger Chaos, mehr messbarer Fortschritt",
];

const landingKpiItems = [
  {
    id: "kpi-1",
    value: "+100",
    label: "PROJEKTE",
  },
  {
    id: "kpi-2",
    value: "+50",
    label: "KUNDEN",
  },
  {
    id: "kpi-3",
    value: "+1000",
    label: "STUNDEN ERFAHRUNG",
  },
  {
    id: "kpi-4",
    value: "+10",
    label: "AUSZEICHNUNGEN",
  },
];

export type LandingPage1Props = {
  className?: string;
  hero1?: Hero1Props;
  personIntro1?: CoachIntro1Props;
  audienceSegments1?: AudienceSegments1Props;
  photoGrid1?: InstagramGrid1Props;
  videoPlaylist1?: VideoPlaylist1Props;
  publications1?: Publications1Props;
  hero1WithForm?: Hero1WithFormProps;
  contactSection1?: ContactSection1Props;
  method1?: ComponentProps<typeof Method1>;
  appShowcase1?: AppShowcase1Props;
  kpiGrid1?: ComponentProps<typeof KpiGrid1>;
  partnersStrip1?: PartnersStrip1Props;
  beforeAfterGrid1?: ComponentProps<typeof BeforeAfterGrid1>;
  cvTimeline1?: ComponentProps<typeof CvTimeline1>;
  newsletter1?: Newsletter1Props;
  ourCustomers?: ComponentProps<typeof OurCustomers>;
  faq1?: ComponentProps<typeof Faq1>;
  hero2?: Hero2Props;
  sectionJump?: ComponentProps<typeof FixedSectionJump>;
  scrollProgress?: ComponentProps<typeof ScrollProgressWidget>;
};

type ResolvedLandingPage1Props = {
  className: string;
  hero1: Hero1Props;
  personIntro1: CoachIntro1Props;
  audienceSegments1: AudienceSegments1Props;
  photoGrid1: InstagramGrid1Props;
  videoPlaylist1: VideoPlaylist1Props;
  publications1: Publications1Props;
  hero1WithForm: Hero1WithFormProps;
  contactSection1: ContactSection1Props;
  method1: ComponentProps<typeof Method1>;
  appShowcase1: AppShowcase1Props;
  kpiGrid1: ComponentProps<typeof KpiGrid1>;
  partnersStrip1: PartnersStrip1Props;
  beforeAfterGrid1: ComponentProps<typeof BeforeAfterGrid1>;
  cvTimeline1: ComponentProps<typeof CvTimeline1>;
  newsletter1: Newsletter1Props;
  ourCustomers: ComponentProps<typeof OurCustomers>;
  faq1: ComponentProps<typeof Faq1>;
  hero2: Hero2Props;
  sectionJump: ComponentProps<typeof FixedSectionJump>;
  scrollProgress: ComponentProps<typeof ScrollProgressWidget>;
};

export function getDefaultLandingPage1Props(): LandingPage1Props {
  return {
    className: "min-h-screen",
    hero1: {
      backgroundMediaSrc: "",
      backgroundMediaType: "auto",
      backgroundMediaObjectPosition: "center center",
      backgroundMediaAlt: "Hero",
    },
    personIntro1: {
      label: "Beratung & Betreuung",
      title: "Erreiche deine Ziele",
      subtitle: "Mit der einzigen Betreuung, die alle wichtigen Bereiche vereint.",
      description: "Was andere getrennt machen, koordinieren wir zusammen: Strategie, Umsetzung, Feedback, Fortschritt.",
      features: [
        "Ganzheitliche Betreuung inklusive",
        "Fachliche Beratung",
        "Individuelle Planung",
        "Laufende Optimierung",
        "Persönliche Begleitung",
      ],
      imageSrc: "",
      imageAlt: "Team Portrait",
      badges: [
        { id: "badge-1", text: "Beratung", position: "top-right" },
        { id: "badge-2", text: "Betreuung & Support", position: "bottom-left" },
        { id: "badge-3", text: "10+ Jahre Erfahrung", position: "bottom-right" },
      ],
      primaryCtaLabel: "Anfragen",
      primaryCtaHref: "/contact",
      secondaryCtaLabel: "Mehr erfahren",
      secondaryCtaHref: "/about-me",
      socialProofCount: "100+",
      socialProofLabel: "Kunden betreut",
    },
    audienceSegments1: {
      label: "Für wen ist das Angebot?",
      title: "Für alle, die Ergebnisse nicht dem Zufall überlassen wollen.",
      subtitle: "Egal ob Einstieg, Stillstand oder ambitioniertes Ziel: das Angebot ist für dich, wenn du klare Prioritäten und persönliches Feedback willst.",
      items: [
        {
          id: "audience-1",
          title: "Du willst endlich Struktur statt Ständig-Neustart.",
          description: "Ideal, wenn Motivation da ist, aber die einzelnen Bausteine noch nicht stabil zusammenspielen.",
          badge: "Einstieg",
          bullets: [
            "Du brauchst einen klaren Fahrplan",
            "Du willst alltagstaugliche Routinen aufbauen",
            "Du suchst persönliche Orientierung statt Standardplan",
          ],
        },
        {
          id: "audience-2",
          title: "Du bist bereits aktiv, aber dein Fortschritt stockt.",
          description: "Sinnvoll, wenn du schon investierst, aber ohne klares System unter deinen Möglichkeiten bleibst.",
          badge: "Stillstand",
          bullets: [
            "Du drehst dich im Kreis",
            "Dir fehlen objektive Anpassungen und Feedback",
            "Du willst weniger Trial-and-Error und mehr Klarheit",
          ],
        },
        {
          id: "audience-3",
          title: "Du willst ambitionierte Ziele sauber umsetzen.",
          description: "Passend, wenn du gezielt auf ein hohes Ziel hinarbeitest und dafür eng begleitet werden willst.",
          badge: "Ambitioniert",
          bullets: [
            "Du willst messbaren Progress statt Bauchgefühl",
            "Du erwartest individuelle Betreuung auf hohem Niveau",
            "Du bist bereit, konsequent umzusetzen",
          ],
        },
      ],
      ctaLabel: "Strategiegespräch anfragen",
      ctaHref: "/contact",
    },
    photoGrid1: {
      label: "Social Media",
      title: "Einblicke aus dem Alltag",
      subtitle: "Ein Blick hinter die Kulissen: Momente, Fortschritt und Ergebnisse.",
      handle: "@example",
      profileHref: "",
      images: [],
      ctaLabel: "Profil ansehen",
      ctaHref: "",
      autoScrollInterval: 5000,
    },
    videoPlaylist1: {
      label: "Videos",
      title: "Ausgewählte Videos.",
      subtitle: "Einblicke aus Beratung, Umsetzung und Praxis.",
      videos: [],
      autoPlay: false,
    },
    publications1: {
      title: "Publiziert. Praxisnah. Fundiert.",
      subtitle: "Fachliche Arbeiten aus Praxis und Forschung.",
      columns: 2,
      publicationItems: [],
      bookItems: [],
    },
    hero1WithForm: {
      backgroundMediaSrc: "",
      backgroundMediaType: "auto",
      backgroundMediaAlt: "Hero",
      formKey: "hero_contact_quick",
      formTheme: "hero",
      formEnableMultiStep: true,
      formFieldsPerStep: 6,
      formMultiStepMinFields: 10,
    },
    contactSection1: {
      label: "Finaler CTA",
      title: "Lass uns starten.",
      subtitle: "Wenn du bereit bist, den nächsten Schritt zu gehen, trag dich direkt ein. So sehen wir schnell, ob das Angebot zu deinem Ziel passt.",
      formKey: "landing_contact",
      formTheme: "sage",
      formEnableMultiStep: true,
      formFieldsPerStep: 8,
      formMultiStepMinFields: 12,
      imageSrc: "",
      imageAlt: "Kontakt",
    },
    method1: {},
    appShowcase1: {
      label: "Betreuung per App",
      title: "Alle Daten. Ein System. Klarer Fortschritt.",
      subtitle: "Deine Betreuung läuft digital und strukturiert: Fortschritt, Planung und Support an einem Ort.",
      appName: "Companion App",
      usePhoneFrame: false,
      features: landingAppFeatures,
      mockImages: [],
      ctaLabel: "Anfragen",
      ctaHref: "/contact",
    },
    kpiGrid1: {
      label: "Ergebnisse in Zahlen",
      title: "Klare Struktur. Klare Kennzahlen.",
      subtitle: "So wird Fortschritt messbar und steuerbar.",
      items: landingKpiItems,
    },
    partnersStrip1: {
      label: "Partner",
      title: "Vertrauen von starken Partnern",
      subtitle: "Ausgewählte Partner und Kooperationen.",
      items: landingPartnerItems,
      speedPxPerSecond: 44,
      itemSize: 80,
    },
    beforeAfterGrid1: {
      label: "Vorher/Nachher",
      title: "Transformationen auf einen Blick",
      subtitle:
        "Interaktiv vergleichen, wie strukturierte Arbeit Ergebnisse verändert.",
      items: landingBeforeAfterItems,
    },
    cvTimeline1: {
      label: "CV",
      title: "Werdegang von unten nach oben",
      subtitle: "Stationen und Abschlüsse in einer kompakten Timeline.",
      profile: landingCvProfile,
      items: landingCvItems,
    },
    newsletter1: {},
    ourCustomers: {
      label: "Social Proof",
      title: "Bewiesen durch Ergebnisse. Vertraut von Kunden",
      customers: landingCustomers,
    },
    faq1: {},
    hero2: {},
    sectionJump: {
      enabled: true,
      title: "Abschnitt wählen",
      buttonLabel: "Gehe zu",
      offsetTop: 92,
      items: [
        { key: "hero1", label: "Start" },
        { key: "personIntro1", label: "Profil" },
        { key: "audienceSegments1", label: "Für wen?" },
        { key: "method1", label: "Methode" },
        { key: "appShowcase1", label: "App" },
        { key: "beforeAfterGrid1", label: "Ergebnisse" },
        ...(showPhotoGridSection ? [{ key: "photoGrid1", label: "Galerie" }] : []),
        { key: "publications1", label: "Publikationen" },
        { key: "faq1", label: "FAQ" },
        { key: "contactSection1", label: "Kontakt" },
      ],
    },
    scrollProgress: {
      enabled: true,
      position: "top",
      height: 5,
      progressColor: "linear-gradient(90deg, #ef4444, #f97316)",
      trackColor: "rgba(15, 23, 42, 0.14)",
      showPercentage: false,
    },
  };
}

function resolveLandingPage1Props(input: LandingPage1Props = {}): ResolvedLandingPage1Props {
  const defaults = getDefaultLandingPage1Props();
  const defaultBeforeAfterGrid = (defaults.beforeAfterGrid1 ?? {
    label: "Vorher/Nachher",
    title: "Transformationen auf einen Blick",
    subtitle:
      "Interaktiv vergleichen, wie strukturierte Arbeit Ergebnisse verändert.",
    items: landingBeforeAfterItems,
  }) as ComponentProps<typeof BeforeAfterGrid1>;
  const defaultCvTimeline = (defaults.cvTimeline1 ?? {
    label: "CV",
    title: "Werdegang von unten nach oben",
    subtitle: "Stationen und Abschlüsse in einer kompakten Timeline.",
    profile: landingCvProfile,
    items: landingCvItems,
  }) as ComponentProps<typeof CvTimeline1>;
  const defaultOurCustomers = (defaults.ourCustomers ?? {
    label: "Social Proof",
    title: "Bewiesen durch Ergebnisse. Vertraut von Kunden",
    customers: landingCustomers,
  }) as ComponentProps<typeof OurCustomers>;

  return {
    className:
      typeof input.className === "string" && input.className.trim().length > 0
        ? input.className
        : (defaults.className ?? "min-h-screen"),
    hero1: { ...(defaults.hero1 ?? {}), ...(input.hero1 ?? {}) },
    personIntro1: { ...(defaults.personIntro1 ?? {}), ...(input.personIntro1 ?? {}) },
    audienceSegments1: { ...(defaults.audienceSegments1 ?? {}), ...(input.audienceSegments1 ?? {}) },
    photoGrid1: { ...(defaults.photoGrid1 ?? {}), ...(input.photoGrid1 ?? {}) },
    videoPlaylist1: { ...(defaults.videoPlaylist1 ?? {}), ...(input.videoPlaylist1 ?? {}) },
    publications1: { ...(defaults.publications1 ?? {}), ...(input.publications1 ?? {}) },
    hero1WithForm: { ...(defaults.hero1WithForm ?? {}), ...(input.hero1WithForm ?? {}) },
    contactSection1: { ...(defaults.contactSection1 ?? {}), ...(input.contactSection1 ?? {}) },
    method1: { ...(defaults.method1 ?? {}), ...(input.method1 ?? {}) },
    appShowcase1: { ...(defaults.appShowcase1 ?? {}), ...(input.appShowcase1 ?? {}) },
    kpiGrid1: { ...(defaults.kpiGrid1 ?? {}), ...(input.kpiGrid1 ?? {}) },
    partnersStrip1: { ...(defaults.partnersStrip1 ?? {}), ...(input.partnersStrip1 ?? {}) },
    beforeAfterGrid1: {
      ...defaultBeforeAfterGrid,
      ...(input.beforeAfterGrid1 ?? {}),
    },
    cvTimeline1: { ...defaultCvTimeline, ...(input.cvTimeline1 ?? {}) },
    newsletter1: { ...(defaults.newsletter1 ?? {}), ...(input.newsletter1 ?? {}) },
    ourCustomers: { ...defaultOurCustomers, ...(input.ourCustomers ?? {}) },
    faq1: { ...(defaults.faq1 ?? {}), ...(input.faq1 ?? {}) },
    hero2: { ...(defaults.hero2 ?? {}), ...(input.hero2 ?? {}) },
    sectionJump: {
      ...(defaults.sectionJump ?? {}),
      ...(input.sectionJump ?? {}),
      items: ((input.sectionJump?.items ?? defaults.sectionJump?.items ?? []).filter((item) =>
        showPhotoGridSection ? true : item.key !== "photoGrid1",
      )),
    },
    scrollProgress: { ...(defaults.scrollProgress ?? {}), ...(input.scrollProgress ?? {}) },
  };
}

export default function LandingPage1(props: LandingPage1Props = {}) {
  const resolved = resolveLandingPage1Props(props);

  return (
    <main className={resolved.className}>
      <ScrollProgressWidget {...resolved.scrollProgress} />
      <div id="hero1" className="scroll-mt-28">
        <Hero1 {...resolved.hero1} />
      </div>
      <div id="personIntro1" className="scroll-mt-28 bg-background">
        <CoachIntro1 {...resolved.personIntro1} />
      </div>
      <div id="audienceSegments1" className="scroll-mt-28 bg-secondary/35">
        <AudienceSegments1 {...resolved.audienceSegments1} />
      </div>
      <div id="method1" className="scroll-mt-28 bg-background">
        <Method1 {...resolved.method1} />
      </div>
      <div id="appShowcase1" className="scroll-mt-28 bg-secondary/35">
        <AppShowcase1 {...resolved.appShowcase1} />
      </div>
      <div id="beforeAfterGrid1" className="scroll-mt-28 bg-secondary/35">
        <BeforeAfterGrid1 {...resolved.beforeAfterGrid1} />
      </div>
      <div id="kpiGrid1" className="scroll-mt-28 bg-background">
        <KpiGrid1 {...resolved.kpiGrid1} />
      </div>
      <div id="partnersStrip1" className="scroll-mt-28 bg-background">
        <PartnersStrip1 {...resolved.partnersStrip1} />
      </div>
      {showPhotoGridSection ? (
        <div id="photoGrid1" className="scroll-mt-28 bg-background">
          <InstagramGrid1 {...resolved.photoGrid1} />
        </div>
      ) : null}
      {Array.isArray(resolved.videoPlaylist1.videos) && resolved.videoPlaylist1.videos.length > 0 ? (
        <div id="videoPlaylist1" className="scroll-mt-28 bg-zinc-950">
          <VideoPlaylist1 {...resolved.videoPlaylist1} />
        </div>
      ) : null}
      <div id="publications1" className="scroll-mt-28 bg-secondary/35">
        <Publications1 {...resolved.publications1} />
      </div>
      <div id="faq1" className="scroll-mt-28 bg-background">
        <Faq1 {...resolved.faq1} />
      </div>
      <div id="contactSection1" className="scroll-mt-28 bg-background">
        <ContactSection1 {...resolved.contactSection1} />
      </div>
      <FixedSectionJump {...resolved.sectionJump} />
    </main>
  );
}
