// ---------------------------------------------------------------------------
// Portfolio — Projekte samt Medien. Code-Default der Seite „portfolio".
//
// Gelesen von /portfolio (Übersicht), /portfolio/[slug] (Projektseite) und der
// Startseite (ausgewählte Arbeiten). Eine Liste, drei Leser: wer ein Projekt im
// Admin ergänzt, hat es überall.
//
// Medien liegen unter public/media/projekte/<slug>/. Zu jedem Video gibt es ein
// Standbild (`.webp`) und einen stummen 4-Sekunden-Loop (`-preview.mp4`) für
// Kacheln — das Original lädt erst, wenn jemand es abspielt.
// ---------------------------------------------------------------------------

export type ProjectMedia = {
  kind: "video" | "image";
  src: string;
  /** Standbild eines Videos. Bei Bildern leer. */
  poster?: string;
  /** Stummer Kurz-Loop für Kacheln. Bei Bildern leer. */
  preview?: string;
  /** Hochformat (Reel, 9:16) oder Querformat (16:9 / 3:2). */
  format: "vertical" | "landscape";
  title?: string;
  alt?: string;
};

export type Project = {
  slug: string;
  title: string;
  client: string;
  category: string;
  /** Filter auf /portfolio: Video oder Foto. */
  discipline: "video" | "foto";
  year: string;
  tagline: string;
  summary: string;
  services: string[];
  instagramHandle?: string;
  instagramHref?: string;
  websiteHref?: string;
  cover: string;
  coverPreview?: string;
  featured: boolean;
  media: ProjectMedia[];
};

export type PortfolioContent = {
  hero: { eyebrow: string; title: string; lead: string };
  projects: Project[];
  cta: { title: string; lead: string; label: string; href: string };
};

const M = "/media/projekte";

function reel(slug: string, name: string, title: string): ProjectMedia {
  return {
    kind: "video",
    src: `${M}/${slug}/${name}.mp4`,
    poster: `${M}/${slug}/${name}.webp`,
    preview: `${M}/${slug}/${name}-preview.mp4`,
    format: "vertical",
    title,
  };
}

function film(slug: string, name: string, title: string): ProjectMedia {
  return { ...reel(slug, name, title), format: "landscape" };
}

function photo(slug: string, name: string, alt: string, format: ProjectMedia["format"] = "landscape"): ProjectMedia {
  return { kind: "image", src: `${M}/${slug}/${name}.webp`, format, alt };
}

export const PORTFOLIO_DEFAULTS: PortfolioContent = {
  hero: {
    eyebrow: "Portfolio",
    title: "Ausgewählte Arbeiten",
    lead: "Imagefilme, Reels, Aftermovies und Fotografie für Marken, Schulen und Unternehmen zwischen Köln, Bonn und darüber hinaus. Jedes Projekt von der Idee bis zum fertigen Schnitt aus einer Hand.",
  },
  projects: [
    {
      slug: "aat-flugschule",
      title: "Advanced Aviation Training",
      client: "AAT Flugschule",
      category: "Fotografie · Imagefilm",
      discipline: "foto",
      year: "2026",
      tagline: "Die Kamera hat den Luftraum erschlossen.",
      summary:
        "Drei Drehtage am Flugplatz Bonn-Hangelar: Imagefilm, Hero-Video und sämtliche Fotos der neuen Website. Herzstück sind Air-to-Air-Aufnahmen, bei denen aus einem Flugzeug heraus ein zweites im Flug fotografiert und gefilmt wurde — technisch und logistisch die anspruchsvollste Produktion des Jahres.",
      services: ["Konzept", "Air-to-Air-Fotografie", "Imagefilm", "Teamfotos", "Website-Bildwelt"],
      instagramHandle: "@advanced_aviation_training",
      instagramHref: "https://www.instagram.com/advanced_aviation_training/",
      websiteHref: "https://advanced-aviation.de/",
      cover: `${M}/aat-flugschule/dsc00526.webp`,
      featured: true,
      media: [
        photo("aat-flugschule", "dsc00526", "Kleinflugzeug der AAT Flugschule im Sinkflug über Feldern im goldenen Abendlicht"),
        photo("aat-flugschule", "dsc01813", "Das Team der AAT Flugschule auf dem Rollfeld", "vertical"),
        photo("aat-flugschule", "dsc00503", "Cessna D-EDBO im Flug über Feldern, aufgenommen aus einem zweiten Flugzeug"),
        photo("aat-flugschule", "dsc00570", "Cockpit mit Instrumenten während des Flugs"),
        photo("aat-flugschule", "dsc00507", "Kleinflugzeug unter dem Hangardach auf dem Vorfeld"),
        photo("aat-flugschule", "dsc00547", "Blick aus dem Flugzeug auf Bonn und den Rhein"),
        photo("aat-flugschule", "dsc02095", "Fluglehrer der AAT Flugschule vor dem Flugzeug"),
        photo("aat-flugschule", "dsc02127", "Team vor einer Cirrus mit geöffneten Türen"),
      ],
    },
    {
      slug: "noroo",
      title: "NOROO",
      client: "NOROO Fashion",
      category: "Reels · Modemarke",
      discipline: "video",
      year: "2024",
      tagline: "Der Style hat den Feed erobert.",
      summary:
        "Eine Serie aus Short-Form-Reels für die Streetwear-Marke NOROO: Tracksuits und Shirts in Szene gesetzt mit schnellem Schnitt, sauberem Color Grading und Sounddesign, das im Feed hängen bleibt.",
      services: ["Creative Direction", "Reels", "Color Grading", "Sounddesign"],
      instagramHandle: "@noroo.official",
      instagramHref: "https://www.instagram.com/noroo.official/reels/",
      websiteHref: "https://noroo.de/",
      cover: `${M}/noroo/tracksuit-grau.webp`,
      coverPreview: `${M}/noroo/tracksuit-grau-preview.mp4`,
      featured: true,
      media: [
        reel("noroo", "tracksuit-grau", "Grey Tracksuit"),
        reel("noroo", "tracksuit-gruen", "Green Tracksuit"),
        reel("noroo", "tracksuit-blau", "Blue Tracksuit"),
        reel("noroo", "tshirt-schwarz", "Black Tee"),
        film("noroo", "tshirt-schwarz-16x9", "Black Tee · 16:9"),
      ],
    },
    {
      slug: "velten-toennies",
      title: "Velten & Tönnies",
      client: "Velten & Tönnies Juweliere",
      category: "Reels · Luxusjuwelier",
      discipline: "video",
      year: "2026",
      tagline: "Präzision, die man sieht.",
      summary:
        "Luxusuhren und Brillantschmuck verlangen Licht, Ruhe und ein Auge fürs Detail. Für Velten & Tönnies entstehen regelmäßig Reels und Imagevideos, die jedes Stück stilvoll und markengerecht inszenieren.",
      services: ["Produktvideo", "Makro-Aufnahmen", "Reels", "Color Grading"],
      websiteHref: "https://www.velten-toennies-juweliere.de/",
      cover: `${M}/velten-toennies/rolex-datejust.webp`,
      coverPreview: `${M}/velten-toennies/rolex-datejust-preview.mp4`,
      featured: true,
      media: [
        reel("velten-toennies", "rolex-datejust", "Rolex Datejust"),
        reel("velten-toennies", "imagefilm", "Imagefilm"),
        reel("velten-toennies", "ice-cream", "Ice Cream"),
      ],
    },
    {
      slug: "berufskolleg",
      title: "Berufskolleg Bleibergquelle",
      client: "Berufskolleg Bleibergquelle",
      category: "Imagefilm · Interviews",
      discipline: "video",
      year: "2026",
      tagline: "Acht Imagefilme an einem Drehtag.",
      summary:
        "Ein Drehtag, acht Stunden, acht Imagefilme: strukturierter Ablauf, durchdachtes Technik-Setup und Interviews, die zeigen, wofür die Schule steht. Gemacht, um neue Schülerinnen, Schüler und Azubis zu erreichen.",
      services: ["Interview-Setup", "Imagefilm", "Recruiting-Content", "Untertitel"],
      websiteHref: "https://www.bkbleibergquelle.de/",
      cover: `${M}/berufskolleg/interview-1.webp`,
      coverPreview: `${M}/berufskolleg/interview-1-preview.mp4`,
      featured: true,
      media: [
        film("berufskolleg", "interview-1", "Interview 1"),
        film("berufskolleg", "interview-2", "Interview 2"),
        film("berufskolleg", "interview-3", "Interview 3"),
        film("berufskolleg", "interview-4", "Interview 4"),
        film("berufskolleg", "interview-5", "Interview 5"),
      ],
    },
    {
      slug: "sport-treff",
      title: "Athletik & Fitness",
      client: "Sport-Treff",
      category: "Reels · Fitnessstudio",
      discipline: "video",
      year: "2026",
      tagline: "Der Grind hat jetzt seinen Auftritt.",
      summary:
        "Energie, Schweiß und Community: Reels und Werbespots für Sport-Treff, vom High-Energy-Clip über Athletenportraits bis zum Sommerfest.",
      services: ["Reels", "Werbespot", "Athletenportraits", "Event"],
      websiteHref: "https://sport-treff.de/",
      cover: `${M}/sport-treff/high-energy.webp`,
      coverPreview: `${M}/sport-treff/high-energy-preview.mp4`,
      featured: true,
      media: [
        reel("sport-treff", "high-energy", "High Energy"),
        reel("sport-treff", "ilias", "Ilias"),
        reel("sport-treff", "ramtin", "Ramtin"),
        reel("sport-treff", "werbung-sport-treff", "Werbespot"),
        reel("sport-treff", "sommerfest", "Sommerfest"),
        film("sport-treff", "ilias-16x9", "Ilias · 16:9"),
      ],
    },
    {
      slug: "events",
      title: "Events & Aftermovies",
      client: "Diverse Veranstalter",
      category: "Aftermovies",
      discipline: "video",
      year: "2025–2026",
      tagline: "Feier braucht Erinnerungen.",
      summary:
        "Vom Fachkongress bis zur Geburtstagsfeier: Aftermovies, die die Atmosphäre eines Abends einfangen. Unter anderem für den EEBUS Summit & Plugfest 2025, das Marriott Hotel und Live-Music-Nächte.",
      services: ["Event-Videografie", "Aftermovie", "Highlight-Reels", "Sounddesign"],
      cover: `${M}/events/live-music.webp`,
      coverPreview: `${M}/events/live-music-preview.mp4`,
      featured: false,
      media: [
        film("events", "eebus-summit", "EEBUS Summit & Plugfest 2025"),
        film("events", "live-music", "Live Music Aftermovie"),
        film("events", "geburtstag", "Geburtstag Aftermovie"),
        film("events", "sicherheitsdienst", "TR Sicherheitsdienst"),
        reel("events", "marriott", "Marriott Aftermovie"),
      ],
    },
    {
      slug: "sg8-drive",
      title: "SG8 Drive",
      client: "SG8 Drive Fahrschule",
      category: "Reels · Fahrschule",
      discipline: "video",
      year: "2026",
      tagline: "Mehr Reichweite, mehr Fahrschüler.",
      summary:
        "Planung, Struktur und Skript komplett übernommen, Dreh in Bonn souverän geleitet: Kurz-Reels für SG8 Drive, die auf Instagram deutlich mehr Reichweite gebracht haben.",
      services: ["Skript", "Regie", "Reels", "Sounddesign", "Farbkorrektur"],
      websiteHref: "https://sg8drive.de/",
      cover: `${M}/sg8-drive/sg8-drive.webp`,
      coverPreview: `${M}/sg8-drive/sg8-drive-preview.mp4`,
      featured: false,
      media: [reel("sg8-drive", "sg8-drive", "SG8 Drive"), reel("sg8-drive", "sg8-reel", "SG8 Reel")],
    },
    {
      slug: "produkte",
      title: "Produktfotografie",
      client: "Lenimor · Uhren & Schmuck",
      category: "Fotografie · Produkte",
      discipline: "foto",
      year: "2025",
      tagline: "Zeitlos und druckreif.",
      summary:
        "Produktfotos für die Skincare-Linie Lenimor und hochwertige Uhren im Studio- und Ladenlicht. Bilder, die auch Jahre später noch auf Website, Print und Social eingesetzt werden.",
      services: ["Produktfotografie", "Studiolicht", "Retusche", "Web & Print"],
      cover: `${M}/produkte/dsc02451.webp`,
      featured: false,
      media: [
        photo("produkte", "dsc02451", "Glashütte-Uhren in der Auslage des Juweliers"),
        photo("produkte", "lenimor-1", "Lenimor Pflegeprodukt freigestellt", "vertical"),
        photo("produkte", "dsc02586", "Rolex Daytona am Handgelenk"),
        photo("produkte", "dsc02516", "Goldene Rolex Datejust auf dem Uhrenkissen", "vertical"),
        photo("produkte", "dsc02598", "Rolex Daytona Bicolor am Handgelenk"),
        photo("produkte", "lenimor-2", "Lenimor Produktaufnahme", "vertical"),
        photo("produkte", "dsc02601", "Rolex Daytona mit schwarzem Zifferblatt"),
        photo("produkte", "lenimor-3", "Lenimor Produktaufnahme", "vertical"),
        photo("produkte", "dsc02522", "Rolex Datejust in Gold auf dem Uhrenkissen", "vertical"),
        photo("produkte", "lenimor-4", "Lenimor Produktaufnahme", "vertical"),
        photo("produkte", "lenimor-extra-1", "Lenimor Serie", "vertical"),
        photo("produkte", "lenimor-extra-2", "Lenimor Serie", "vertical"),
        photo("produkte", "lenimor-extra-3", "Lenimor Serie", "vertical"),
        photo("produkte", "lenimor-extra-4", "Lenimor Serie", "vertical"),
        photo("produkte", "lenimor-extra-5", "Lenimor Serie", "vertical"),
        photo("produkte", "lenimor-extra-6", "Lenimor Serie", "vertical"),
        photo("produkte", "lenimor-extra-7", "Lenimor Serie", "vertical"),
      ],
    },
  ],
  cta: {
    title: "Dein Projekt als Nächstes?",
    lead: "Erzähl mir von deiner Idee. Im kostenlosen Erstgespräch klären wir Ziel, Umfang und Budget.",
    label: "Projekt starten",
    href: "/kontakt",
  },
};
