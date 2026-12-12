// Startseiten-Hero — die Rechnerei hinter der Bühne.
//
// Prinzip aus der Hero-Werkstatt: alles hängt an genau einer Zahl, dem
// Scroll-Fortschritt `p` der Sektion (0 = gerade angekommen, 1 = durch).
// Zoom, Fläche, Kino-Balken und Texteinlauf leiten sich daraus ab. Im Markup
// steht keine Mathematik; die Komponente schreibt nur die Ergebnisse als
// CSS-Variablen auf die Sektion.

/** „breit“ = Querformat ab 768 px (mit Kino-Balken), sonst „schmal“. */
export type Modus = "breit" | "schmal";

/** Media-Query für den breiten Modus — dieselbe steht in globals.css. */
export const BREIT_QUERY = "(min-width: 768px) and (min-aspect-ratio: 4/3)";

/**
 * Maße von League Gothic in em, im Browser nachgemessen (canvas measureText,
 * SVG getExtentOfChar). Daraus ergibt sich, wo im Wort der Zoom ansetzt,
 * ohne dass zur Laufzeit gemessen werden muss.
 */
export const SCHRIFT = {
  /** Versalhöhe. */
  versal: 0.735,
  /** Strichstärke des „I“. */
  strichI: 0.108,
  /** Mitte des „I“ in VISUALS, gemessen von der Mitte von „SMITH VISUALS“. */
  iBreit: 0.255,
  /** Mitte des „I“ in SMITH, gemessen von der Wortmitte. */
  iSchmal: 0.055,
  /** Halber Zeilenabstand der zweizeiligen Fassung. */
  luecke: 0.06,
} as const;

/** Auf min…max begrenzen; NaN wird zu min. */
export function klemme(wert: number, min = 0, max = 1): number {
  if (Number.isNaN(wert)) return min;
  return Math.min(Math.max(wert, min), max);
}

/** Abschnitt aus dem Fortschritt herausschneiden und auf 0…1 spreizen. */
export function spanne(p: number, von: number, bis: number): number {
  if (bis <= von) return p >= bis ? 1 : 0;
  return klemme((p - von) / (bis - von));
}

/** Weich an- und auslaufen (smoothstep). */
export function weich(t: number): number {
  const x = klemme(t);
  return x * x * (3 - 2 * x);
}

/** Schnell ankommen, sanft absetzen — für Texte, die einlaufen. */
export function ankunft(t: number): number {
  const x = klemme(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Fortschritt aus der Lage der Sektion. `oben` ist rect.top (negativ, sobald
 * die Sektion nach oben hinausläuft). Gemessen wird gegen die Höhe der
 * klebenden Bühne statt gegen innerHeight: auf dem Handy ist die Bühne 100svh
 * hoch, innerHeight springt mit der Adressleiste.
 */
export function fortschritt(oben: number, hoehe: number, buehneHoehe: number): number {
  const strecke = hoehe - buehneHoehe;
  if (strecke <= 0) return 0;
  return klemme(-oben / strecke);
}

/**
 * Wie weit die Schrift wachsen muss, bis der Strich des „I“ die ganze Bühne
 * deckt — plus Reserve, damit am Ende kein Rand der Fläche stehen bleibt.
 */
export function zoomZiel(breite: number, hoehe: number, schrift: number): number {
  if (schrift <= 0) return 1;
  const quer = breite / (SCHRIFT.strichI * schrift);
  const hoch = hoehe / (SCHRIFT.versal * schrift);
  return Math.max(quer, hoch) * 1.25;
}

/** Punkt (in px der Bühne), um den die Schrift wächst: die Mitte des „I“. */
export function zoomMitte(modus: Modus, breite: number, hoehe: number, schrift: number): { x: number; y: number } {
  if (modus === "breit") {
    return { x: breite / 2 + SCHRIFT.iBreit * schrift, y: hoehe / 2 };
  }
  // Zweizeilig: SMITH steht oben, seine Versalmitte liegt über der Bühnenmitte.
  return {
    x: breite / 2 + SCHRIFT.iSchmal * schrift,
    y: hoehe / 2 - (SCHRIFT.luecke + SCHRIFT.versal / 2) * schrift,
  };
}

interface Takt {
  zoom: [number, number];
  platte: [number, number];
  balken: [number, number];
  dunkel: [number, number];
  zeile1: [number, number];
  zeile2: [number, number];
  text: [number, number];
  aktionen: [number, number];
}

/**
 * Drehbuch je Modus. Breit: Schrift → Kino-Format 2,39:1 (die Fläche wird zu
 * den Balken) → kurzer Halt → Balken öffnen, Titel läuft ein. Schmal: kein
 * Kino-Format (auf Hochkant bliebe ein Streifen), dafür kürzere Strecke.
 */
const TAKT: Record<Modus, Takt> = {
  breit: {
    zoom: [0.04, 0.5],
    platte: [0.36, 0.5],
    balken: [0.6, 0.8],
    dunkel: [0.6, 0.82],
    zeile1: [0.64, 0.78],
    zeile2: [0.68, 0.82],
    text: [0.74, 0.88],
    aktionen: [0.78, 0.92],
  },
  schmal: {
    zoom: [0.04, 0.5],
    platte: [0.36, 0.5],
    balken: [0, 0],
    dunkel: [0.48, 0.68],
    zeile1: [0.52, 0.68],
    zeile2: [0.56, 0.72],
    text: [0.62, 0.78],
    aktionen: [0.66, 0.82],
  },
};

export interface Stand {
  /** Maßstab der Schrift (1 = Ausgang). */
  zoom: number;
  /** Deckkraft der schwarzen Fläche mit dem Schriftfenster. */
  platte: number;
  /** Maßstab des Films selbst — fährt gegen die Schrift leicht zurück. */
  film: number;
  /** Kino-Balken, 1 = 2,39:1, 0 = offen. */
  balken: number;
  /** Abdunklung hinter dem Titel. */
  dunkel: number;
  zeile1: number;
  zeile2: number;
  text: number;
  aktionen: number;
  /** Scroll-Hinweis am Anfang. */
  hinweis: number;
  /** Sind die Buttons sichtbar genug, um sie klickbar zu machen? */
  bedienbar: boolean;
}

/**
 * Der ganze Zustand der Bühne zu einem Fortschritt. Der Zoom läuft
 * exponentiell (zielZoom hoch t): so wirkt die Fahrt gleichmäßig schnell,
 * statt am Anfang zu kriechen und am Ende zu springen.
 */
export function stand(p: number, modus: Modus, zielZoom: number): Stand {
  const t = TAKT[modus];
  const z = weich(spanne(p, ...t.zoom));
  const aktionen = ankunft(spanne(p, ...t.aktionen));
  return {
    zoom: Math.pow(Math.max(zielZoom, 1), z),
    platte: 1 - spanne(p, ...t.platte),
    film: 1.12 - 0.12 * z,
    balken: modus === "breit" ? 1 - weich(spanne(p, ...t.balken)) : 0,
    dunkel: weich(spanne(p, ...t.dunkel)),
    zeile1: ankunft(spanne(p, ...t.zeile1)),
    zeile2: ankunft(spanne(p, ...t.zeile2)),
    text: ankunft(spanne(p, ...t.text)),
    aktionen,
    hinweis: 1 - spanne(p, 0, 0.06),
    bedienbar: aktionen > 0.5,
  };
}

/** Fortschritt, bei dem der Titel komplett steht — Sprungziel für Tastatur-Fokus. */
export function fertigBei(modus: Modus): number {
  return Math.min(1, TAKT[modus].aktionen[1] + 0.02);
}

/** Timecode HH:MM:SS:FF aus Sekunden. */
export function timecode(sekunden: number, fps = 30): string {
  const s = Math.max(0, sekunden);
  const ganz = Math.floor(s);
  const f = Math.min(fps - 1, Math.floor((s - ganz) * fps));
  const zwei = (n: number) => String(n).padStart(2, "0");
  return `${zwei(Math.floor(ganz / 3600))}:${zwei(Math.floor(ganz / 60) % 60)}:${zwei(ganz % 60)}:${zwei(f)}`;
}
