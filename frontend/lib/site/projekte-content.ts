// ---------------------------------------------------------------------------
// Projektseiten (/projekte/<slug>) — Code-Default der Seite „projekte".
//
// Redaktionell editierbar unter /admin/seiten/projekte. Struktur und Labels:
// lib/site/schemas/projekte.ts. Jede Projektseite ist eine Folge von Blöcken;
// der Block-Typ (`type`) entscheidet, welche Felder er liest.
//
// Quelle: die Projektseiten im Kunden-Entwurf (projekt-*.html). Texte 1:1,
// ohne die Deko-Nummern 01/02/03 vor den Ablauf-Schritten.
// ---------------------------------------------------------------------------

export type BlockType = "film" | "steps" | "gallery" | "photos" | "grid" | "feature" | "quote" | "credit";
export type GalleryVariant = "photos" | "films" | "reels";

/** Ein Medium: Foto, Film mit Play-Knopf oder stummer Loop — je nach Block. */
export type ProjectMedia = {
  title: string;
  desc: string;
  caption: string;
  image: string;
  alt: string;
  video: string;
  poster: string;
  /** Beschriftung des Play-Knopfs für Screenreader, z. B. „Imagefilm abspielen“. */
  playLabel: string;
  /** Label unten links auf dem Film, z. B. „Imagefilm · 1:13 Min.“. */
  duration: string;
  /** CSS object-position, z. B. „center 40%“. */
  position: string;
};

export type ProjectStep = { title: string; text: string };
export type GalleryGroup = { label: string; items: ProjectMedia[] };

export type ProjectBlock = {
  type: BlockType;
  eyebrow: string;
  heading: string;
  /** film: Fließtext · credit: Text, Links als [Label](/ziel) */
  text: string;
  list: string[];
  meta: string;
  /** film: Hoch- oder Querformat */
  layout: "portrait" | "wide";
  video: string;
  poster: string;
  playLabel: string;
  duration: string;
  steps: ProjectStep[];
  variant: GalleryVariant;
  groups: GalleryGroup[];
  /** photos, grid, feature */
  items: ProjectMedia[];
  quote: string;
  author: string;
};

export type ProjectFact = { label: string; value: string };
export type ProjectCta = { title: string; text: string; label: string; href: string };

export type ProjectPage = {
  slug: string;
  title: string;
  lead: string;
  metaTitle: string;
  metaDescription: string;
  facts: ProjectFact[];
  blocks: ProjectBlock[];
  /** Leerer Titel = kein Abschlussblock. */
  cta: ProjectCta;
};

export type ProjekteContent = { projects: ProjectPage[] };

// --- Bausteine -------------------------------------------------------------

const EMPTY_MEDIA: ProjectMedia = {
  title: "",
  desc: "",
  caption: "",
  image: "",
  alt: "",
  video: "",
  poster: "",
  playLabel: "",
  duration: "",
  position: "",
};

const EMPTY_BLOCK: ProjectBlock = {
  type: "film",
  eyebrow: "",
  heading: "",
  text: "",
  list: [],
  meta: "",
  layout: "wide",
  video: "",
  poster: "",
  playLabel: "",
  duration: "",
  steps: [],
  variant: "photos",
  groups: [],
  items: [],
  quote: "",
  author: "",
};

export const emptyMedia = (m: Partial<ProjectMedia>): ProjectMedia => ({ ...EMPTY_MEDIA, ...m });
export const emptyBlock = (b: Partial<ProjectBlock> & { type: BlockType }): ProjectBlock => ({ ...EMPTY_BLOCK, ...b });

const P = "/assets/projects";

/** Film mit Play-Knopf in einer Galerie. */
const film = (dir: string, name: string, title: string, desc: string, duration: string, playLabel?: string, poster = "jpg") =>
  emptyMedia({
    video: `${P}/${dir}/${name}.mp4`,
    poster: poster === "jpg" ? `${P}/${dir}/${name}.jpg` : `${P}/${dir}/${name}-poster.webp`,
    title,
    desc,
    duration,
    playLabel: playLabel ?? `${title} abspielen`,
  });

/** Stummer Loop im horizontalen Raster. */
const loop = (src: string, alt = "", poster = "") => emptyMedia({ video: src, poster, alt });
const shot = (src: string, alt: string) => emptyMedia({ image: src, alt });

const CTA_HEADING = "Ähnliches Projekt geplant?";
const CTA_LABEL = "Kostenfreies Erstgespräch vereinbaren";
const CTA_ALLROUND =
  "Lassen Sie uns in einem kostenfreien Erstgespräch klären, wie wir Ihre Einrichtung, Ihr Unternehmen oder Ihr Event optimal in Szene setzen.";
const cta = (anfrage: string, text = CTA_ALLROUND): ProjectCta => ({
  title: CTA_HEADING,
  text,
  label: CTA_LABEL,
  href: `/kontakt?anfrage=${encodeURIComponent(anfrage)}`,
});
const NO_CTA: ProjectCta = { title: "", text: "", label: "", href: "" };

// --- Inhalte ---------------------------------------------------------------

export const PROJEKTE_DEFAULTS: ProjekteContent = {
  projects: [
    {
      slug: "carlution-batch",
      title: "Carlution | Batch-Produktion in Serie",
      lead: "Für Carlution sind durch klare Vorab-Planung und fertige Skripte in zwei Batch-Drehs erst 28 Videos in 4 Stunden und anschließend 40 Videos in 8 Stunden entstanden, ergänzt durch fortlaufende Produktionen in den Autohäusern Bach, Brucker und Himmels.",
      metaTitle: "Carlution | Batch-Produktion für Autohäuser",
      metaDescription:
        "Für Carlution habe ich in Batch-Drehs ganze Video-Serien für die Autohäuser Bach, Brucker und Himmels produziert: 28 Videos in 4 Stunden, 40 Videos in 8 Stunden.",
      facts: [
        { label: "Kunde", value: "Carlution, Marketing für Autohäuser" },
        { label: "Autohäuser", value: "Bach, Brucker und Himmels" },
        { label: "Batch-Drehs", value: "28 Videos in 4 Std. und 40 Videos in 8 Std." },
        { label: "Einsatz", value: "Instagram, TikTok, LinkedIn und Vertrieb" },
      ],
      blocks: [
        emptyBlock({
          type: "film",
          layout: "portrait",
          video: `${P}/carlution-batch/bach-imagefilm.mp4`,
          poster: `${P}/carlution-batch/bach-imagefilm.jpg`,
          playLabel: "Imagefilm von Autohaus Bach abspielen",
          duration: "Imagefilm · 1:13 Min.",
          eyebrow: "Das Konzept",
          heading: "Ein Drehtag, Content für Wochen.",
          text: "Carlution betreut Autohäuser im Marketing. Für die Häuser Bach, Brucker und Himmels habe ich mit fertigen Skripten und einem festen Ablauf pro Drehtag ganze Serien an Kurzvideos gedreht: Interviews mit Inhabern und Team, Fahrzeug-Walkarounds, Ratgeber, Trends und Sketche. Dazu kommen Imagefilme wie dieser für Autohaus Bach.",
          list: [
            "Skripte und Drehplan vorab abgestimmt",
            "Interviews, Walkarounds, Ratgeber und Sketche",
            "Untertitel und Grafiken im Schnitt",
            "Hochformat für Instagram, TikTok und LinkedIn",
          ],
          meta: "Zum Abspielen auf einen Film klicken. Die Filme laufen mit Ton.",
        }),
        emptyBlock({
          type: "steps",
          eyebrow: "So läuft ein Batch-Dreh",
          heading: "Erst planen, dann in Serie drehen.",
          steps: [
            { title: "Planung", text: "Themen, Skripte und Reihenfolge stehen vor dem Drehtag fest. Jedes Video hat seinen Platz im Ablauf." },
            {
              title: "Dreh",
              text: "Licht und Ton werden einmal eingerichtet, dann folgt Video auf Video: 28 Videos in 4 Stunden beim ersten, 40 Videos in 8 Stunden beim zweiten Batch.",
            },
            { title: "Schnitt", text: "Jedes Video bekommt Untertitel, Grafiken und Sounddesign und ist fertig zum Posten auf allen Kanälen." },
          ],
        }),
        emptyBlock({
          type: "gallery",
          variant: "reels",
          eyebrow: "Filme aus der Serie",
          heading: "Drei Autohäuser, viele Formate.",
          groups: [
            {
              label: "Autohaus Bach",
              items: [
                film("carlution-batch", "bach-gute-laune-full", "Trend: Wer hat immer gute Laune?", "Das Team im Trend-Format", "0:21 Min."),
                film("carlution-batch", "bach-markus-vision", "Interview mit dem Inhaber", "Leitspruch und Vision des Autohauses", "0:50 Min."),
                film("carlution-batch", "bach-kundenstory-hilux", "Kundenstory", "Was der Hilux im Alltag abkönnen muss", "0:34 Min."),
              ],
            },
            {
              label: "Autohaus Brucker",
              items: [
                film("carlution-batch", "brucker-rolf-winterraeder", "Ratgeber: Rolf erklärt's", "Folge 5: Winterräder oder Ganzjahresräder?", "0:56 Min."),
                film("carlution-batch", "brucker-sketch-hilux", "Sketch", "Toyota Hilux mit einem Augenzwinkern", "0:26 Min."),
                film("carlution-batch", "brucker-carporn-hilux", "Modellfilm Toyota Hilux", "Cinematic Detailaufnahmen vom Fahrzeug", "0:34 Min."),
              ],
            },
            {
              label: "Autohaus Himmels",
              items: [
                film("carlution-batch", "himmels-carmen-warum", "Interview: Warum Himmels?", "Was Kundinnen und Kunden hier erwartet", "0:23 Min."),
                film("carlution-batch", "himmels-walkaround-rav4", "Walkaround Toyota RAV4", "Das Fahrzeug kurz und knapp vorgestellt", "0:20 Min."),
                film("carlution-batch", "himmels-carmen-schnellfragen", "Schnellfragen", "Kurze Fragen, schnelle Antworten", "0:31 Min."),
              ],
            },
          ],
        }),
        emptyBlock({
          type: "quote",
          quote: "„Mega, wie professionell, sympathisch gut und so unkompliziert mit dir zu arbeiten ist.“",
          author: "Carlution",
        }),
      ],
      cta: cta(
        "Unternehmen",
        "Lassen Sie uns in einem kostenfreien Erstgespräch klären, wie wir Ihre Content-Serie planen und an einem Drehtag umsetzen.",
      ),
    },
    {
      slug: "carlution-rtl",
      title: "Carlution x RTL | Event-Produktion in Köln",
      lead: "Für das gemeinsame Kundenevent von Carlution und RTL in Köln habe ich Vorträge, Gäste-Interviews und einen Recap-Film produziert. Daraus ist eine fortlaufende Zusammenarbeit mit weiteren Produktionen entstanden.",
      metaTitle: "",
      metaDescription:
        "Für das gemeinsame Kundenevent von Carlution und RTL in Köln habe ich Vorträge, Gäste-Interviews und einen Recap-Film produziert.",
      facts: [
        { label: "Kunde", value: "Carlution x RTL, Kundenevent in Köln" },
        { label: "Format", value: "Recap-Film, Interviews und Vorträge" },
        { label: "Setup", value: "Zwei Kameras und direkter Tonabgriff" },
        { label: "Ergebnis", value: "Folgeaufträge in den Autohäusern" },
      ],
      blocks: [
        emptyBlock({
          type: "film",
          layout: "wide",
          video: `${P}/carlution-rtl/rtl-recap-wide.mp4`,
          poster: `${P}/carlution-rtl/rtl-recap-wide.jpg`,
          playLabel: "Recap-Film zum Event von Carlution und RTL abspielen",
          duration: "Recap · 1:16 Min.",
          eyebrow: "Der Recap-Film",
          heading: "Ein Abend bei RTL in Köln.",
          text: "Carlution und RTL haben gemeinsam Autohäuser zu einem Kundenevent nach Köln eingeladen. Ich habe den Tag begleitet: Vorträge auf der Bühne, Gespräche mit Gästen und Speakern und die Eindrücke hinter den Kulissen. Der Recap-Film fasst das Event in gut einer Minute zusammen.",
          list: [
            "Recap im Querformat und als Hochformat-Reel",
            "Interviews mit Speakern und Gästen",
            "Vorträge mit zwei Kameras aufgezeichnet",
            "Direkter Tonabgriff für sauberen Ton",
          ],
          meta: "Zum Abspielen auf einen Film klicken. Die Filme laufen mit Ton.",
        }),
        emptyBlock({
          type: "steps",
          eyebrow: "So lief das Projekt",
          heading: "Ein Event, mehrere Formate.",
          steps: [
            { title: "Vorbereitung", text: "Ablauf und Interviews vorab mit Carlution abgestimmt, damit am Eventtag jeder Moment sitzt." },
            { title: "Eventtag", text: "Vorträge mit zwei Kameras und direktem Ton, dazwischen Interviews mit Gästen und Eindrücke vom Abend." },
            { title: "Ergebnis", text: "Recap-Film, Hochformat-Reels mit den Interviews und Material für das laufende Marketing von Carlution." },
          ],
        }),
        emptyBlock({
          type: "gallery",
          variant: "reels",
          eyebrow: "Interviews vom Event",
          heading: "Stimmen aus dem Saal.",
          groups: [
            {
              label: "",
              items: [
                film("carlution-rtl", "rtl-benjamin", "Speaker im Interview", "Interview-Reel vom Eventabend", "1:04 Min."),
                film("carlution-rtl", "rtl-interview-2", "Stimme vom Event", "Speaker im Gespräch vor der Carlution-Wand", "0:43 Min."),
                film("carlution-rtl", "rtl-interview-3", "Gäste im Gespräch", "Zwei Gäste im Interview", "0:54 Min."),
              ],
            },
          ],
        }),
      ],
      cta: cta(
        "Event",
        "Lassen Sie uns in einem kostenfreien Erstgespräch klären, wie wir Ihr Event filmisch begleiten und daraus Content für Wochen machen.",
      ),
    },
    {
      slug: "autohaus-brucker",
      title: "Autohaus Brucker | Short-Form-Content in Serie",
      lead: "Short-Form-Content für den Toyota-Händler Autohaus Brucker in Pfullendorf. Für den Dreh bin ich aus Köln angereist.",
      metaTitle: "",
      metaDescription:
        "Short-Form-Content für den Toyota-Händler Autohaus Brucker in Pfullendorf. Geplante Serienproduktion vor Ort mit Skripten und Live-Regiemonitor.",
      facts: [
        { label: "Kunde", value: "Autohaus Brucker (Toyota-Händler, Pfullendorf)" },
        { label: "Format", value: "Short-Form-Content in Serie & Interviews" },
        { label: "Besonderheit", value: "Anreise aus Köln, Dreh mit Skript & Live-Regiemonitor" },
        { label: "Einsatz", value: "Instagram, TikTok & Social Media" },
      ],
      blocks: [
        emptyBlock({
          type: "photos",
          items: [
            emptyMedia({
              image: "/assets/fotos/w32-projekt-autohaus-brucker-dreh.webp",
              alt: "Dreh mit Gimbal vor Autohaus Brucker",
              caption: "Dreh mit Gimbal vor dem Autohaus Brucker in Pfullendorf",
              position: "center 35%",
            }),
            emptyMedia({
              image: "/assets/fotos/w33-projekt-autohaus-brucker-interview.webp",
              alt: "Interview-Dreh im Büro mit Live-Monitor",
              caption: "Interview-Dreh im Büro mit Live-Regiemonitor",
              position: "center center",
            }),
          ],
        }),
        emptyBlock({
          type: "quote",
          quote: "„Gleiche Denkweise, gleiche Ideen: Zusammen macht's einfach mehr Spaß!“",
          author: "Mitarbeiter, Autohaus Brucker",
        }),
      ],
      cta: cta(
        "Unternehmen",
        "Lassen Sie uns in einem kostenfreien Erstgespräch klären, wie wir für Ihr Unternehmen an einem Drehtag Content für Monate produzieren.",
      ),
    },
    {
      slug: "autohaus-bach",
      title: "Autohaus Bach | Video-Content & Interviews",
      lead: "Professionelle Video- und Interview-Produktion direkt im Showroom und in der Kundenlounge von Autohaus Bach, mit Profi-Licht-Setup und Live-Regiemonitor.",
      metaTitle: "",
      metaDescription: "Showroom- und Interview-Produktion mit Profi-Licht und Live-Regiemonitor für das Autohaus Bach.",
      facts: [
        { label: "Kunde", value: "Autohaus Bach" },
        { label: "Format", value: "Interviews & Social-Media-Videos" },
        { label: "Setup", value: "Profi-Licht im Showroom & Live-Regiemonitor" },
        { label: "Einsatz", value: "Social Media & Unternehmenskommunikation" },
      ],
      blocks: [
        emptyBlock({
          type: "photos",
          items: [
            emptyMedia({
              image: "/assets/fotos/w30-kachel-mehr-kunden.webp",
              alt: "Interview-Set mit Profi-Licht im Showroom von Autohaus Bach",
              caption: "Interview-Set mit Profi-Licht im Showroom von Autohaus Bach",
              position: "center center",
            }),
            emptyMedia({
              image: "/assets/fotos/w31-projekt-autohaus-bach-showroom.webp",
              alt: "Interview-Setup in der Kundenlounge von Autohaus Bach",
              caption: "Interview-Setup in der Kundenlounge von Autohaus Bach",
              position: "center 40%",
            }),
          ],
        }),
      ],
      cta: cta("Unternehmen", "Lassen Sie uns in einem kostenfreien Erstgespräch klären, wie wir Ihr Unternehmen optimal in Szene setzen."),
    },
    {
      slug: "aat-flugschule",
      title: "Advanced Aviation Training | Imagefilm, Hero-Video und Fotos",
      lead: "Für die Flugschule am Flugplatz Bonn-Hangelar habe ich in drei Drehtagen ein komplettes visuelles Konzept umgesetzt: Imagefilm, Hero-Video und sämtliche Website-Fotos. Highlight sind die Air-to-Air-Aufnahmen, bei denen aus einem Flugzeug heraus ein anderes im Flug gefilmt wurde.",
      metaTitle: "",
      metaDescription: "",
      facts: [
        { label: "Kunde", value: "Advanced Aviation Training, Flugplatz Bonn-Hangelar" },
        { label: "Umfang", value: "Imagefilm, Hero-Video, komplettes Foto-Set" },
        { label: "Drehzeit", value: "3 Drehtage, am Boden und in der Luft" },
        { label: "Highlight", value: "Air-to-Air-Aufnahmen im Flug" },
      ],
      blocks: [
        emptyBlock({
          type: "film",
          layout: "portrait",
          video: `${P}/aat/aat-imagefilm.mp4`,
          poster: `${P}/aat/aat-imagefilm-poster.webp`,
          playLabel: "Imagefilm von Advanced Aviation Training abspielen",
          duration: "Imagefilm · 6:14 Min.",
          eyebrow: "Der Imagefilm",
          heading: "Menschen, Flugzeuge und der Blick von oben.",
          text: "Im Imagefilm erzählen Geschäftsführer Stefan Markler und das Team selbst, wie die Ausbildung bei AAT abläuft und was die Flugschule ausmacht. Dazwischen zeigen Aufnahmen vom Vorfeld, aus dem Cockpit und aus der Luft, wie sich Fliegen lernen in Hangelar anfühlt.",
          list: [
            "Interviews mit Geschäftsführung und Fluglehrern",
            "Air-to-Air-Aufnahmen aus einem zweiten Flugzeug",
            "Vorflugcheck, Hangar und Cockpit",
            "Hochformat für Website und Social Media",
          ],
          meta: "Zum Abspielen auf den Film klicken. Der Film läuft mit Ton.",
        }),
        emptyBlock({
          type: "steps",
          eyebrow: "So lief das Projekt",
          heading: "Drei Tage, zwei Flugzeuge, ein Konzept.",
          steps: [
            { title: "Planung", text: "Drehplan für drei Tage, abgestimmt auf Wetter, Flugbetrieb und das beste Licht am Abend." },
            { title: "Dreh", text: "Interviews im Büro, Team- und Flugzeugfotos am Boden und Air-to-Air-Aufnahmen über Bonn und dem Rheinland." },
            { title: "Ergebnis", text: "Imagefilm, Hero-Video für die Startseite und ein komplettes Foto-Set für Website und Social Media." },
          ],
        }),
        emptyBlock({
          type: "gallery",
          variant: "photos",
          eyebrow: "Fotos aus dem Projekt",
          heading: "In der Luft und am Boden.",
          groups: [
            {
              label: "",
              items: [
                emptyMedia({
                  image: `${P}/aat-flugschule/dsc00503.webp`,
                  title: "Air-to-Air über dem Rheinland",
                  desc: "Die Cessna im Flug, aufgenommen aus einem zweiten Flugzeug",
                }),
                emptyMedia({
                  image: `${P}/aat-flugschule/dsc00526.webp`,
                  title: "Cirrus im Abendlicht",
                  desc: "Air-to-Air-Aufnahme kurz vor Sonnenuntergang",
                }),
                emptyMedia({ image: `${P}/aat-flugschule/dsc00547.webp`, title: "Blick aus dem Cockpit", desc: "Bonn und der Rhein von oben" }),
                emptyMedia({
                  image: `${P}/aat-flugschule/dsc00570.webp`,
                  title: "Cockpit bei Sonnenuntergang",
                  desc: "Instrumente und Avionik im Abendlicht",
                }),
                emptyMedia({ image: `${P}/aat-flugschule/dsc00507.webp`, title: "Vor dem Hangar", desc: "Die Cirrus auf dem Vorfeld in Hangelar" }),
                emptyMedia({
                  image: `${P}/aat-flugschule/dsc02127.webp`,
                  title: "Das Team vor der Cirrus",
                  desc: "Gruppenfoto für Website und Social Media",
                }),
              ],
            },
          ],
        }),
      ],
      cta: cta("Bildungseinrichtung"),
    },
    {
      slug: "schule",
      title: "Berufskolleg Bleibergquelle | Imagefilme",
      lead: "Für das Berufskolleg sind an einem einzigen Drehtag acht Imagefilme entstanden, je einer pro Bildungsgang. Strukturierte Planung und ein durchdachtes Setup machen diese Effizienz möglich.",
      metaTitle: "",
      metaDescription: "",
      facts: [
        { label: "Kunde", value: "Berufskolleg Bleibergquelle" },
        { label: "Umfang", value: "8 Imagefilme, einer pro Bildungsgang" },
        { label: "Drehzeit", value: "1 Drehtag" },
        { label: "Ziel", value: "Neue Schülerinnen und Schüler gewinnen" },
      ],
      blocks: [
        emptyBlock({
          type: "film",
          layout: "wide",
          video: `${P}/berufskolleg/bk-fachoberschule.mp4`,
          poster: `${P}/berufskolleg/bk-fachoberschule-poster.webp`,
          playLabel: "Imagefilm Fachoberschule abspielen",
          duration: "Fachoberschule · 1:09 Min.",
          eyebrow: "Beispiel: Fachoberschule",
          heading: "Ein Bildungsgang, eine Minute, alles Wichtige.",
          text: "Jeder Film stellt einen Bildungsgang vor: Eine Lehrkraft erklärt, was man dort lernt und für wen er passt. Szenen aus dem Unterricht zeigen, wie der Alltag am Berufskolleg aussieht.",
          list: [
            "Einheitlicher Look für alle acht Filme",
            "Interviews plus echte Unterrichtsszenen",
            "Rund eine Minute pro Film, ideal für Website und Social Media",
          ],
          meta: "Zum Abspielen auf den Film klicken. Die Filme laufen mit Ton.",
        }),
        emptyBlock({
          type: "steps",
          eyebrow: "So lief der Drehtag",
          heading: "Acht Filme an einem Tag.",
          steps: [
            { title: "Vorbereitung", text: "Fragen und Szenen pro Bildungsgang vorab festgelegt, mit einem festen Zeitplan für alle Lehrkräfte." },
            { title: "Ein Drehtag", text: "Ein Interview-Set für alle Gespräche, dazwischen kurze Szenen direkt im Unterricht." },
            { title: "Ergebnis", text: "Acht Imagefilme im gleichen Stil, fertig für Website, Social Media und Infoveranstaltungen." },
          ],
        }),
        emptyBlock({
          type: "gallery",
          variant: "films",
          eyebrow: "Weitere Filme vom selben Drehtag",
          heading: "Jeder Bildungsgang mit eigenem Film.",
          groups: [
            {
              label: "",
              items: [
                film("berufskolleg", "bk-film-08", "Unterricht und Praxis", "Lehrkraft im Interview, Szenen aus Klasse und Schulalltag", "1:13 Min.", "Imagefilm Unterricht und Praxis abspielen", "webp"),
                film("berufskolleg", "bk-film-02", "Musik im Unterricht", "Interview mit Chor und Klavier im Musikraum", "1:08 Min.", "Imagefilm Musik im Unterricht abspielen", "webp"),
                film("berufskolleg", "bk-film-03", "Lernen in der Klasse", "Lehrkraft im Interview, Szenen aus dem Klassenraum", "1:07 Min.", "Imagefilm Lernen in der Klasse abspielen", "webp"),
                film("berufskolleg", "bk-film-01", "Bildungsgang im Porträt", "Interview vor einheitlichem Set", "1:09 Min.", "Imagefilm Bildungsgang im Porträt abspielen", "webp"),
                film("berufskolleg", "bk-film-04", "Bildungsgang im Porträt", "Interview mit Einblicken in den Unterricht", "1:10 Min.", "Imagefilm Bildungsgang im Porträt abspielen", "webp"),
                film("berufskolleg", "bk-film-05", "Bildungsgang im Porträt", "Interview vor einheitlichem Set", "1:12 Min.", "Imagefilm Bildungsgang im Porträt abspielen", "webp"),
              ],
            },
          ],
        }),
      ],
      cta: cta("Bildungseinrichtung"),
    },
    {
      slug: "maya-akademie",
      title: "MAYA House of Beauty | Akademievideos & Social Media",
      lead: "Für die Kosmetik-Akademie MAYA House of Beauty in Köln produziere ich regelmäßig Schulungs- und Akademievideos sowie Content für Social Media. Eine langfristige Zusammenarbeit mit mehreren Drehs pro Jahr.",
      metaTitle: "",
      metaDescription: "",
      facts: [
        { label: "Kunde", value: "MAYA House of Beauty (Köln)" },
        { label: "Format", value: "Schulungsvideos, Talking-Head-Videos & Social Media Reels" },
        { label: "Zusammenarbeit", value: "Langfristige Partnerschaft mit mehreren Drehtagen pro Jahr" },
        { label: "Zielgruppe", value: "Schülerinnen, Kursteilnehmerinnen & Social-Media-Community" },
      ],
      blocks: [
        emptyBlock({
          type: "feature",
          items: [
            emptyMedia({
              video: "/assets/portfolio/loops/maya-akademie-loop.mp4",
              poster: "/assets/portfolio/loops/maya-akademie-poster.webp",
              alt: "Ausschnitt aus den Akademievideos für MAYA House of Beauty",
              caption:
                "Ausschnitt aus den Akademievideos für MAYA House of Beauty: Studio-Setup, Licht und Untertitel für jedes Modul",
            }),
          ],
        }),
      ],
      cta: cta("Bildungseinrichtung"),
    },
    {
      slug: "xphysio",
      title: "X-PHYSIO | X-PERIENCE Day & Recruiting-Reels",
      lead: "Für die Physio- und Ergotherapieschule X-PHYSIO habe ich den X-PERIENCE Day begleitet: zwei Panel-Talks in voller Länge, Interviews mit Lehrkräften und Schülern und ein Recap-Aftermovie. Dazu entstehen wöchentlich Recruiting-Reels, die neue Auszubildende ansprechen.",
      metaTitle: "",
      metaDescription: "",
      facts: [
        { label: "Kunde", value: "X-PHYSIO (Physio- und Ergotherapieschule)" },
        { label: "Event", value: "X-PERIENCE Day: 2 Panel-Talks in voller Länge, Interviews & Aftermovie" },
        { label: "Laufend", value: "Wöchentliche Recruiting-Reels für Instagram & TikTok" },
        { label: "Ziel", value: "Schüler- und Auszubildenden-Gewinnung" },
      ],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [
            loop(`${P}/xphysio/xp-mediaday.mp4`, "Media Day bei X-PHYSIO: Azubis vor der Kamera", `${P}/xphysio/xp-mediaday-poster.webp`),
            loop(`${P}/xphysio/xp-abschluss.mp4`, "Aftermovie der Abschlussfeier des Kurses X13", `${P}/xphysio/xp-abschluss-poster.webp`),
            loop(`${P}/xphysio/xp-kurs.mp4`, "Kurs X19 von X-PHYSIO beim gemeinsamen Event", `${P}/xphysio/xp-kurs-poster.webp`),
          ],
        }),
        emptyBlock({ type: "credit", text: "Ausschnitte aus dem Media Day, dem Aftermovie der Abschlussfeier X13 und dem Kursvideo X19." }),
      ],
      cta: cta("Bildungseinrichtung"),
    },
    {
      slug: "esn-more-nutrition",
      title: "ESN & More Nutrition | Event-Begleitung & Porträtfotografie",
      lead: "Für ESN und More Nutrition habe ich ein Firmenevent mit Reden und Get-together begleitet. Dazu sind an einem Drehtag Porträtfotos von rund 100 Mitarbeitenden entstanden.",
      metaTitle: "",
      metaDescription: "",
      facts: [
        { label: "Kunde", value: "ESN & More Nutrition" },
        { label: "Format", value: "Firmenevent, Reden, Get-together & 100+ Mitarbeiterporträts" },
        { label: "Umfang", value: "Video-Begleitung & Porträtstudio am selben Eventtag" },
        { label: "Einsatz", value: "Employer Branding, interne Kommunikation & Social Media" },
      ],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [
            loop(`${P}/esn/esn-interview.mp4`, "Interview aus dem Aftermovie zum Teammeeting von ESN und More Nutrition", `${P}/esn/esn-interview-poster.webp`),
            loop(`${P}/esn/esn-teamfoto.mp4`, "Teamfotos vor der ESN- und More-Fotowand", `${P}/esn/esn-teamfoto-poster.webp`),
            loop(`${P}/esn/esn-applaus.mp4`, "Vortrag und Applaus beim Teammeeting in Frankfurt", `${P}/esn/esn-applaus-poster.webp`),
          ],
        }),
        emptyBlock({
          type: "credit",
          text: "Ausschnitte aus dem Aftermovie zum Teammeeting im Oktober 2026 in Frankfurt. Produziert im Auftrag von [Alves Media](https://alvesmedia.de/). [Ganzes Aftermovie ansehen](/ueber-mich#portfolio-video)",
        }),
      ],
      cta: cta("Event"),
    },
    {
      slug: "event",
      title: "eBus Summit 2025 & Events | Event-Aftermovies",
      lead: "Den eBus Summit 2025 habe ich gemeinsam mit einer Agentur komplett begleitet. Entstanden ist ein Aftermovie, das die Energie der Bühne und der Speaker einfängt.",
      metaTitle: "",
      metaDescription: "",
      facts: [],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [
            loop(`${P}/event-aftermovies/aftermovie-eebusummit-plugfest-2025-eebus.mp4`),
            loop(`${P}/event-aftermovies/aftermovie-marriot.mp4`),
            loop(`${P}/event-aftermovies/geburtstag-aftermovie.mp4`),
            loop(`${P}/event-aftermovies/livemusic-aftermovie.mp4`),
            loop(`${P}/event-aftermovies/tr-sicherheitsdienst.mp4`),
          ],
        }),
      ],
      cta: NO_CTA,
    },
    {
      slug: "athletik",
      title: "Sport-Treff | Social Media Reels und Event",
      lead: "Für das Fitnessstudio Sport-Treff sind energiegeladene Trainings-Reels sowie ein Aftermovie zum Sommerfest entstanden, die das Studio und die Community authentisch zeigen.",
      metaTitle: "",
      metaDescription: "",
      facts: [],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [
            loop(`${P}/athletik/highenergysport.mp4`),
            loop(`${P}/athletik/ilias-v1.mp4`),
            loop(`${P}/athletik/ramtin-v1.mp4`),
            loop(`${P}/athletik/sporttreffsommerfest.mp4`),
            loop(`${P}/athletik/werbung-sporttreff.mp4`),
          ],
        }),
      ],
      cta: NO_CTA,
    },
    {
      slug: "fahrschule",
      title: "SG8 Drive | Social Media Reels",
      lead: "Für die Fahrschule SG8 Drive in Bonn habe ich Planung, Skript, Regie und Schnitt übernommen. Die Reels haben auf Instagram deutlich mehr Reichweite gebracht.",
      metaTitle: "",
      metaDescription: "",
      facts: [],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [loop(`${P}/fahrschule/sg8-drive-v2.mp4`), loop(`${P}/fahrschule/sg8-v1.mp4`)],
        }),
      ],
      cta: NO_CTA,
    },
    {
      slug: "juwelier",
      title: "Velten & Tönnies Juweliere | Social Media Reels",
      lead: "Für den Juwelier Velten & Tönnies entstehen regelmäßig detailreiche Kurzvideos für Social Media. Präzise Nahaufnahmen setzen Luxusuhren und Brillantschmuck hochwertig in Szene.",
      metaTitle: "",
      metaDescription: "",
      facts: [],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [
            loop(`${P}/juwelier/ice-creamv1.mp4`),
            loop(`${P}/juwelier/image-videov1.mp4`),
            loop(`${P}/juwelier/rolex-datejustv1.mp4`),
          ],
        }),
      ],
      cta: NO_CTA,
    },
    {
      slug: "noroo",
      title: "NOROO | Social Media Reels",
      lead: "Für die Modemarke NOROO habe ich dynamische Streetwear-Reels für Instagram produziert. Schnelle Schnitte und stimmige Locations transportieren den Stil der Kollektion.",
      metaTitle: "",
      metaDescription: "",
      facts: [],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [
            loop(`${P}/noroo/graytracksuit.mp4`),
            loop(`${P}/noroo/greentracksuit-giant-ah-txe-txe.mp4`),
            loop(`${P}/noroo/tracksuitblauinsta.mp4`),
            loop(`${P}/noroo/tshirtschwarzinsta-pnl-onizuka-instrumental.mp4`),
          ],
        }),
      ],
      cta: NO_CTA,
    },
    {
      slug: "produkte",
      title: "Produktfotografie | Studio- und Markenbilder",
      lead: "Für Unternehmen und Marken entstehen detailreiche Produktfotos, abgestimmt auf Website, Online-Shop und Social Media.",
      metaTitle: "",
      metaDescription: "",
      facts: [],
      blocks: [
        emptyBlock({
          type: "grid",
          items: [
            "dsc02451",
            "dsc02516",
            "dsc02522-jpg",
            "dsc02586",
            "dsc02598",
            "dsc02601",
            "fabbricamaria-lenimor1",
            "fabbricamaria-lenimor2",
            "fabbricamaria-lenimor3",
            "fabbricamaria-lenimor4",
            "fabbricamaria-lenimor-extra-1",
            "fabbricamaria-lenimor-extra-2",
            "fabbricamaria-lenimor-extra-3",
            "fabbricamaria-lenimor-extra-4",
            "fabbricamaria-lenimor-extra-5",
            "fabbricamaria-lenimor-extra-6",
            "fabbricamaria-lenimor-extra-7",
          ].map((name, i) => shot(`${P}/produkte/${name}.webp`, `Produktfotografie von Smith Visuals, Motiv ${i + 1}`)),
        }),
      ],
      cta: NO_CTA,
    },
  ],
};
