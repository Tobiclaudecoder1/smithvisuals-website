// ---------------------------------------------------------------------------
// Polish UI dictionary. Must mirror the shape of ./de.ts exactly — the
// `Dictionary` type in ../dictionary.ts enforces this at compile time.
// ---------------------------------------------------------------------------

import type { Dictionary } from "../dictionary";

export const pl: Dictionary = {
  languageSwitcher: {
    label: "Język",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "Ta strona została przetłumaczona maszynowo i jest nadal weryfikowana. Wersja niemiecka jest wiążąca.",

  siteHeader: {
    logoSubtitle: "Szablon CMS",
    logoAria: "Strona główna",
    openMenu: "Otwórz menu",
    closeMenu: "Zamknij menu",
  },

  siteFooter: {
    role: "Szablon CMS z kreatorem stron",
    tagline: "Szablon CMS z kreatorem stron, blogiem i zarządzaniem wydarzeniami.",
    sectionPage: "Strona",
    sectionLegal: "Informacje prawne i kontakt",
    visdpLabel: "Odpowiedzialny (V.i.S.d.P.):",
  },

  siteUi: {
    blog: {
      eyebrow: "Aktualności",
      heading: "Wpisy i aktualności.",
      lead: "Aktualności i wpisy.",
      readMore: "Czytaj dalej",
      minShort: "min",
      readingTime: "min czytania",
      back: "Aktualności",
      empty: "Nie opublikowano jeszcze żadnych wpisów.",
    },
    events: {
      backToAll: "Wszystkie terminy",
      upcoming: "Nadchodzące terminy",
      past: "Minione terminy",
      eyebrowUpcoming: "Wkrótce",
      eyebrowPast: "Retrospektywa",
      registrationOpen: "Zapisy otwarte",
    },
  },

  common: {
    loading: "Ładowanie…",
    back: "Wstecz",
    readMore: "Dowiedz się więcej",
    contact: "Kontakt",
    home: "Strona główna",
    onThisPage: "Na tej stronie",
    pageNav: "Nawigacja po stronie",
  },

  notFound: {
    errorLabel: "BŁĄD 404",
    popularPages: "Popularne strony",
    backHome: "Powrót na stronę główną",
    contactCta: "Skontaktuj się",
    helpHeading: "Nie znalazłeś tego, czego szukałeś?",
    helpDirect: "Napisz do nas bezpośrednio",
    helpText: "Powiedz nam, czego szukasz — chętnie pomożemy.",
    navHome: "Strona główna",
    navAbout: "O mnie",
    navTopics: "Blog",
    navContact: "Kontakt",
  },

  shop: {
    title: "Sklep",
    products: "Produkty",
    intro:
      "Wysokiej jakości produkty z przejrzystymi cenami i opcjonalnymi kodami rabatowymi.",
    empty: "Obecnie nie ma dostępnych produktów.",
    inStock: "w magazynie",
    onOrder: "Wykonywane na zamówienie",
    soldOut: "Wyprzedane",
    checkout: "Do kasy",
    paymentByTransfer: "Płatność przelewem bankowym",
  },

  forms: {
    name: "Imię",
    email: "E-mail",
    password: "Hasło",
    message: "Wiadomość",
    subject: "Temat",
    submit: "Wyślij",
    send: "Wyślij",
    required: "Wymagane",
    success: "Dziękujemy! Twoja wiadomość została wysłana.",
    error: "Coś poszło nie tak. Spróbuj ponownie.",
  },

  auth: {
    login: "Zaloguj się",
    signUp: "Zarejestruj się",
    noAccount: "Nie masz konta?",
    registerNow: "Zarejestruj się teraz",
    forgotPassword: "Nie pamiętasz hasła?",
  },
};
