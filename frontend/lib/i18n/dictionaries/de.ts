// ---------------------------------------------------------------------------
// German UI dictionary — SOURCE OF TRUTH for the message shape.
//
// Only hardcoded "chrome" strings live here (site header/footer, nav, 404,
// forms …). Page/section *content* comes from the DB props (default_props +
// the per-locale default_props_i18n map), NOT from this file.
//
// The other locale dictionaries must mirror this shape exactly (enforced via
// the `Dictionary` type in ../dictionary.ts).
// ---------------------------------------------------------------------------

export const de = {
  languageSwitcher: {
    label: "Sprache",
    de: "Deutsch",
    en: "English",
  },

  /** Hinweis-Banner für maschinell übersetzte Sprachen (siehe REVIEW_LOCALES). */
  i18nNotice:
    "Diese Seite wurde automatisch übersetzt und wird noch geprüft. Verbindlich ist die deutsche Fassung.",

  siteHeader: {
    logoSubtitle: "CMS-Template",
    logoAria: "Startseite",
    openMenu: "Menü öffnen",
    closeMenu: "Menü schließen",
  },

  siteFooter: {
    role: "CMS-Template mit Page-Builder",
    tagline: "Ein CMS-Template mit Page-Builder, Blog und Terminverwaltung.",
    sectionPage: "Seite",
    sectionLegal: "Kontakt & Rechtliches",
    visdpLabel: "V.i.S.d.P.:",
  },

  /** Blog/Termine-Chrome. */
  siteUi: {
    blog: {
      eyebrow: "Aktuelles",
      heading: "Beiträge & Neuigkeiten.",
      lead: "Neuigkeiten und Beiträge.",
      readMore: "Weiterlesen",
      minShort: "Min.",
      readingTime: "Min. Lesezeit",
      back: "Aktuelles",
      empty: "Aktuell sind noch keine Beiträge veröffentlicht.",
    },
    events: {
      backToAll: "Alle Termine",
      upcoming: "Kommende Termine",
      past: "Vergangene Termine",
      eyebrowUpcoming: "Demnächst",
      eyebrowPast: "Rückblick",
      registrationOpen: "Anmeldung möglich",
    },
  },

  common: {
    loading: "Wird geladen…",
    back: "Zurück",
    readMore: "Mehr erfahren",
    contact: "Kontakt",
    home: "Startseite",
    onThisPage: "Auf dieser Seite",
    pageNav: "Seitennavigation",
  },

  notFound: {
    errorLabel: "FEHLER 404",
    popularPages: "Beliebte Seiten",
    backHome: "Zur Startseite",
    contactCta: "Kontakt aufnehmen",
    helpHeading: "Nicht gefunden, was Sie suchen?",
    helpDirect: "Schreiben Sie uns direkt",
    helpText: "Sagen Sie uns, wonach Sie suchen — wir helfen Ihnen gern weiter.",
    navHome: "Startseite",
    navAbout: "Zur Person",
    navTopics: "Blog",
    navContact: "Kontakt",
  },

  shop: {
    title: "Shop",
    products: "Produkte",
    intro:
      "Hochwertige Produkte mit transparenter Preisstruktur und optionalen Rabattcodes.",
    empty: "Aktuell sind keine Produkte verfügbar.",
    inStock: "auf Lager",
    onOrder: "Auf Bestellung",
    soldOut: "Ausverkauft",
    checkout: "Kasse",
    paymentByTransfer: "Zahlung per Überweisung",
  },

  forms: {
    name: "Name",
    email: "E-Mail",
    password: "Passwort",
    message: "Nachricht",
    subject: "Betreff",
    submit: "Absenden",
    send: "Senden",
    required: "Pflichtfeld",
    success: "Vielen Dank! Deine Nachricht wurde gesendet.",
    error: "Etwas ist schiefgelaufen. Bitte versuche es erneut.",
  },

  auth: {
    login: "Login",
    signUp: "Registrieren",
    noAccount: "Kein Konto?",
    registerNow: "Jetzt registrieren",
    forgotPassword: "Passwort vergessen?",
  },
};
