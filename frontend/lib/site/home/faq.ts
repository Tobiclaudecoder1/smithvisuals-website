// Häufig gestellte Fragen: alle Fragen auf /faq (mit Suche), eine Auswahl
// davon auf der Startseite (Abschnitt „faqKurz“, Fragen mit `featured`).
import { bool, group, longtext, repeater, select, text } from "../schemas/fields";

/** Themen für die Filter auf /faq. */
export const FAQ_TOPICS = ["Ablauf", "Dreh", "Lieferung & Kosten", "Social Media", "Events & Bildung"];

export type FaqItem = {
  question: string;
  answer: string;
  /** Thema für den Filter auf /faq; leer = nur über die Suche zu finden. */
  topic?: string;
  /** Erscheint auch in der Kurzfassung auf der Startseite. */
  featured?: boolean;
};
export type FaqContent = {
  sectionId: string;
  eyebrow: string;
  title: string;
  items: FaqItem[];
  /** Erste Frage beim Laden aufgeklappt. */
  firstOpen: boolean;
  footerText: string;
  ctaLabel: string;
  ctaHref: string;
};

export const FAQ_DEFAULTS: FaqContent = {
  sectionId: "faq",
  eyebrow: "Antworten",
  title: "Häufig gestellte Fragen",
  firstOpen: true,
  items: [
    {
      question: "Wie läuft eine Zusammenarbeit ab?",
      topic: "Ablauf",
      featured: true,
      answer:
        "In sechs Schritten: Erstgespräch, Konzept, Skript und Drehplan, Dreh mit Live-Regiemonitor, Schnitt und Sounddesign, Feedback und Übergabe, auf Wunsch inklusive Posting. Sie haben die ganze Zeit einen festen Ansprechpartner.",
    },
    {
      question: "Wie schnell erhalte ich meine Videos?",
      topic: "Lieferung & Kosten",
      featured: true,
      answer: "In der Regel innerhalb von 1 bis 2 Wochen nach dem Dreh. Express-Lieferung innerhalb von 48 Stunden ist auf Anfrage möglich.",
    },
    {
      question: "Wie schnell bekomme ich mein Aftermovie?",
      topic: "Events & Bildung",
      featured: false,
      answer: "In der Regel innerhalb von 1 bis 2 Wochen. Ein kurzer Teaser für Social Media ist auf Wunsch schon am nächsten Tag fertig.",
    },
    {
      question: "Was kostet ein Imagefilm?",
      topic: "Lieferung & Kosten",
      featured: true,
      answer:
        "Jedes Projekt wird individuell auf Ihre Ziele abgestimmt. Nach dem kostenfreien Erstgespräch erhalten Sie innerhalb von 24 Stunden ein transparentes Angebot.",
    },
    {
      question: "Wer schreibt das Skript?",
      topic: "Ablauf",
      featured: false,
      answer: "Konzept, Skript und Regie sind in jedem Projekt enthalten. Sie bringen Ihr Wissen ein, ich mache daraus eine Geschichte.",
    },
    {
      question: "Was, wenn mein Team vor der Kamera unsicher ist?",
      topic: "Dreh",
      featured: true,
      answer:
        "Das ist völlig normal. Ich führe Ihr Team mit klaren Anweisungen entspannt durch den Dreh. Die meisten fühlen sich nach wenigen Minuten wohl, und genau diese Natürlichkeit sieht man später im Video.",
    },
    {
      question: "Wie viele Videos entstehen an einem Drehtag?",
      topic: "Dreh",
      featured: true,
      answer:
        "Mit Batch-Produktion sehr viele: Für Carlution sind 28 Videos in 4 Stunden sowie 40 Videos in 8 Stunden entstanden, für ein Berufskolleg acht Imagefilme an einem Drehtag.",
    },
    {
      question: "Kann ich beim Dreh live zusehen?",
      topic: "Dreh",
      featured: false,
      answer:
        "Ja. Sie erhalten einen eigenen Regiemonitor und sehen live, was gedreht wird, aus bis zu 400 Metern Entfernung. So entscheiden Sie direkt am Set mit.",
    },
    {
      question: "Übernehmen Sie auch das Posting?",
      topic: "Social Media",
      featured: false,
      answer: "Ja. Auf Wunsch übernehme ich Captions, Hashtags, Posting und Stories für Instagram, TikTok und LinkedIn.",
    },
    {
      question: "Übernehmen Sie auch die Werbeanzeigen?",
      topic: "Social Media",
      featured: false,
      answer:
        "Ja, auf Wunsch schalte und betreue ich Meta Ads auf Instagram und Facebook. Das Werbebudget zahlen Sie direkt an Meta, meine Betreuung wird separat abgerechnet.",
    },
    {
      question: "Filmen Sie auch Events?",
      topic: "Events & Bildung",
      featured: false,
      answer:
        "Ja, Events sind einer meiner Schwerpunkte. Aftermovies, Interviews vor Ort sowie Vorträge und Panel-Talks in voller Länge, zum Beispiel für ESN & More Nutrition, Carlution x RTL und den eBus Summit. Mehr dazu unter [„Events“](/events).",
    },
    {
      question: "Filmen Sie auch Veranstaltungen an Schulen und Akademien?",
      topic: "Events & Bildung",
      featured: false,
      answer: "Ja. Tag der offenen Tür, Abschlussfeiern und Infotage gehören fest zu meiner Arbeit.",
    },
    {
      question: "In welcher Region sind Sie unterwegs?",
      topic: "Ablauf",
      featured: false,
      answer: "Mein Sitz ist zwischen Köln und Bonn, gedreht wird deutschlandweit. Ob Drehtag, Event oder Podcast: Ich komme zu Ihnen.",
    },
    {
      question: "Wie viele Korrekturschleifen sind enthalten?",
      topic: "Lieferung & Kosten",
      featured: false,
      answer: "Je nach Paket eine bis drei. Weitere Anpassungen sind jederzeit möglich.",
    },
    {
      question: "Wofür darf ich die Videos nutzen?",
      topic: "Lieferung & Kosten",
      featured: false,
      answer: "Sie erhalten die Nutzungsrechte für Website und Social Media. Für bezahlte Werbung und TV gibt es eine erweiterte Lizenz.",
    },
  ],
  footerText: "Weitere Fragen? Ich beantworte sie gern im kostenfreien Erstgespräch.",
  ctaLabel: "Erstgespräch vereinbaren",
  ctaHref: "#kontakt",
};

/** Kurzfassung auf der Startseite. Die Fragen kommen von /faq (Häkchen „Auf der Startseite“). */
export type FaqKurzContent = Omit<FaqContent, "items"> & { allLabel: string; allHref: string };

export const FAQ_KURZ_DEFAULTS: FaqKurzContent = {
  sectionId: "faq",
  eyebrow: "Antworten",
  title: "Häufig gestellte Fragen",
  firstOpen: true,
  footerText: "Weitere Fragen? Ich beantworte sie gern im kostenfreien Erstgespräch.",
  ctaLabel: "Erstgespräch vereinbaren",
  ctaHref: "#kontakt",
  allLabel: "Alle Fragen ansehen",
  allHref: "/faq",
};

export const FAQ_KURZ_SCHEMA = group(170, "Häufige Fragen (Auswahl)", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  firstOpen: bool(30, "Erste Frage aufgeklappt"),
  footerText: text(40, "Text unter den Fragen"),
  ctaLabel: text(50, "Button, Beschriftung"),
  ctaHref: text(60, "Button, Ziel", { advanced: true }),
  allLabel: text(70, "Link zu allen Fragen"),
  allHref: text(80, "Link zu allen Fragen, Ziel", { advanced: true }),
  sectionId: text(90, "Abschnitts-id", { advanced: true }),
}, { description: "Welche Fragen hier stehen, legen Sie auf der Seite „FAQ“ fest (Häkchen „Auf der Startseite“)." });

export const FAQ_SCHEMA = group(170, "Häufige Fragen", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  items: repeater(30, "Fragen", "question", {
    question: text(10, "Frage"),
    answer: longtext(20, "Antwort", { description: "Links so schreiben: [Text](/events)" }),
    topic: select(30, "Thema", FAQ_TOPICS.map((t) => ({ value: t, label: t }))),
    featured: bool(40, "Auf der Startseite"),
  }),
  firstOpen: bool(40, "Erste Frage aufgeklappt"),
  footerText: text(50, "Text unter den Fragen"),
  ctaLabel: text(60, "Button, Beschriftung"),
  ctaHref: text(70, "Button, Ziel", { advanced: true }),
  sectionId: text(80, "Abschnitts-id", { advanced: true }),
});

const LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Antwort als Klartext, Links `[Text](href)` auf ihren Text reduziert (für JSON-LD). */
export function faqPlainAnswer(answer: string): string {
  return answer.replace(LINK_RE, "$1");
}

/** Teilt eine Antwort in Text- und Link-Stücke. */
export function faqAnswerParts(answer: string): Array<{ text: string; href?: string }> {
  const parts: Array<{ text: string; href?: string }> = [];
  let last = 0;
  for (const m of answer.matchAll(LINK_RE)) {
    const i = m.index ?? 0;
    if (i > last) parts.push({ text: answer.slice(last, i) });
    parts.push({ text: m[1], href: m[2] });
    last = i + m[0].length;
  }
  if (last < answer.length) parts.push({ text: answer.slice(last) });
  return parts;
}

/** schema.org FAQPage für den Seitenkopf. */
export function faqJsonLd(c: FaqContent) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.items.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: faqPlainAnswer(i.answer) },
    })),
  };
}
