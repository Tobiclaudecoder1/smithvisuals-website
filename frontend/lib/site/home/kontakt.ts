// Startseite, Abschnitt „Kontakt“ (#kontakt) mit dreistufigem Anfrageformular.
// E-Mail, Telefon, WhatsApp und Instagram kommen aus den Studio-Stammdaten.
import { group, image, longtext, repeater, select, text, textList } from "../schemas/fields";
import { INQUIRY_OPTIONS } from "./pakete";

/** Icons der Themen-Kacheln (Zeichnung in components/sv/home/kontakt-form.tsx). */
export const TOPIC_ICONS = [
  { value: "building", label: "Gebäude" },
  { value: "calendar", label: "Kalender" },
  { value: "mic", label: "Mikrofon" },
  { value: "camera", label: "Kamera" },
  { value: "graduation", label: "Doktorhut" },
  { value: "dots", label: "Punkte" },
];

export type KontaktTopic = { value: string; title: string; desc: string; icon: string };

export type KontaktForm = {
  /** Schlüssel der Formularvorlage (Kontakt › Formularvorlagen), an die gesendet wird. */
  formKey: string;
  step1Title: string;
  step1Hint: string;
  topics: KontaktTopic[];
  step2Title: string;
  step2Hint: string;
  budgetLabel: string;
  budgetOptions: string[];
  sourceLabel: string;
  sourceOptions: string[];
  messageLabel: string;
  messagePlaceholder: string;
  step3Title: string;
  privacyHref: string;
  submitLabel: string;
  note: string;
  successTitle: string;
  successEmail: string;
  successCall: string;
  successWhatsapp: string;
  againLabel: string;
};

export type KontaktContent = {
  sectionId: string;
  eyebrow: string;
  title: string;
  lead: string;
  imageSrc: string;
  imageAlt: string;
  text: string;
  badge: string;
  quickLabel: string;
  bigmailLabel: string;
  form: KontaktForm;
};

export const KONTAKT_DEFAULTS: KontaktContent = {
  sectionId: "kontakt",
  eyebrow: "Projekt starten",
  title: "Lassen Sie uns über Ihr nächstes Projekt sprechen.",
  lead: "Erzählen Sie mir kurz, wer Sie sind und was Sie vorhaben. Sie erhalten innerhalb von 24 Stunden eine Antwort mit ersten Ideen.",
  imageSrc: "/assets/fotos/w04-kontakt-portrait.webp",
  imageAlt: "Tobiasz Smith mit Kamera-Gimbal",
  text: "Ob Content-Partner, Event, Podcast oder Imagefilm: Sie erhalten schnittfertige Videos und passende Fotos aus einer Hand. Schreiben Sie mir direkt oder nutzen Sie das Formular für ein kostenfreies Erstgespräch.",
  badge: "Eingetragener Handwerksbetrieb · Handwerkskammer zu Köln · Betriebsnr. 1241751",
  quickLabel: "Lieber direkt schreiben?",
  bigmailLabel: "Lieber direkt per E-Mail?",
  form: {
    formKey: "erstgespraech",
    step1Title: "Worum geht es?",
    step1Hint: "Tippen Sie einfach an, was am besten passt.",
    topics: [
      { value: "Unternehmen", title: "Content in Serie", desc: "Videos für Social Media", icon: "building" },
      { value: "Event", title: "Event", desc: "Aftermovie, Talks, Interviews", icon: "calendar" },
      { value: "Podcast", title: "Podcast", desc: "Aufnahme und Clips", icon: "mic" },
      { value: "Imagefilm", title: "Imagefilm", desc: "Unternehmen vorstellen", icon: "camera" },
      { value: "Bildungseinrichtung", title: "Bildung", desc: "Schule, Akademie, Recruiting", icon: "graduation" },
      { value: "Sonstiges", title: "Etwas anderes", desc: "Erzählen Sie es mir", icon: "dots" },
    ],
    step2Title: "Ein paar Eckdaten",
    step2Hint: "Alles freiwillig. Hilft mir aber, Ihnen direkt passende Ideen zu schicken.",
    budgetLabel: "Budgetrahmen",
    budgetOptions: ["Noch offen", "bis 1.000 €", "1.000 bis 2.500 €", "2.500 bis 5.000 €", "ab 5.000 €"],
    sourceLabel: "Wie haben Sie mich gefunden?",
    sourceOptions: ["Empfehlung", "Instagram", "LinkedIn", "Google", "Auf einem Event", "Anders"],
    messageLabel: "Ihr Vorhaben in ein paar Worten",
    messagePlaceholder: "Zum Beispiel: 10 Reels pro Monat für unser Autohaus (optional)",
    step3Title: "Wie darf ich Sie erreichen?",
    privacyHref: "/datenschutz",
    submitLabel: "Kostenfreies Erstgespräch anfragen",
    note: "*Pflichtfelder · Antwort innerhalb von 24 Stunden",
    successTitle: "ist angekommen!",
    successEmail: "Ich melde mich innerhalb von 24 Stunden persönlich per E-Mail, mit ersten Ideen zu Ihrem Vorhaben.",
    successCall: "Ich rufe Sie innerhalb von 24 Stunden persönlich an, mit ersten Ideen zu Ihrem Vorhaben.",
    successWhatsapp: "Ich schreibe Ihnen innerhalb von 24 Stunden auf WhatsApp, mit ersten Ideen zu Ihrem Vorhaben.",
    againLabel: "Weitere Anfrage senden",
  },
};

export const KONTAKT_SCHEMA = group(
  180,
  "Kontakt",
  {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    lead: longtext(30, "Einleitung"),
    imageSrc: image(40, "Foto"),
    imageAlt: text(50, "Bildbeschreibung", { advanced: true }),
    text: longtext(60, "Text neben dem Formular"),
    badge: text(70, "Handwerksbetrieb-Hinweis"),
    quickLabel: text(80, "Über WhatsApp/Instagram"),
    bigmailLabel: text(90, "Über der großen E-Mail-Adresse"),
    form: group(100, "Formular", {
      step1Title: text(10, "Schritt 1, Frage"),
      step1Hint: text(20, "Schritt 1, Hinweis"),
      topics: repeater(30, "Themen-Kacheln", "title", {
        title: text(10, "Titel"),
        desc: text(20, "Unterzeile"),
        icon: select(30, "Icon", TOPIC_ICONS),
        value: select(40, "Thema", INQUIRY_OPTIONS, {
          description: "Darüber wählen Buttons auf der Seite die Kachel vor.",
          advanced: true,
        }),
      }),
      step2Title: text(40, "Schritt 2, Überschrift"),
      step2Hint: text(50, "Schritt 2, Hinweis"),
      budgetLabel: text(60, "Budget, Frage"),
      budgetOptions: textList(70, "Budget, Auswahl"),
      sourceLabel: text(80, "Quelle, Frage"),
      sourceOptions: textList(90, "Quelle, Auswahl"),
      messageLabel: text(100, "Nachricht, Beschriftung"),
      messagePlaceholder: text(110, "Nachricht, Platzhalter"),
      step3Title: text(120, "Schritt 3, Überschrift"),
      submitLabel: text(130, "Absenden-Button"),
      note: text(140, "Hinweis unter dem Button"),
      successTitle: text(150, "Danke-Meldung, Überschrift (nach „Danke, Name, Ihre Anfrage“)"),
      successEmail: longtext(160, "Danke-Text bei Kontakt per E-Mail"),
      successCall: longtext(170, "Danke-Text bei Rückruf"),
      successWhatsapp: longtext(180, "Danke-Text bei WhatsApp"),
      againLabel: text(190, "Button „Weitere Anfrage“"),
      privacyHref: text(200, "Link Datenschutzerklärung", { advanced: true }),
      formKey: text(210, "Formularvorlage (Schlüssel)", {
        description: "Vorlage unter Kontakt › Formularvorlagen; braucht die Felder name, email, phone, subject, message, datenschutz.",
        advanced: true,
      }),
    }),
    sectionId: text(110, "Abschnitts-id", { advanced: true }),
  },
  { description: "E-Mail, Telefon, WhatsApp und Instagram kommen aus den Stammdaten (Seite „Kontakt“ › Studio)." },
);
