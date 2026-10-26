// ---------------------------------------------------------------------------
// English UI dictionary. Must mirror the shape of ./de.ts exactly — the
// `Dictionary` type in ../dictionary.ts enforces this at compile time.
// ---------------------------------------------------------------------------

import type { Dictionary } from "../dictionary";

export const en: Dictionary = {
  languageSwitcher: {
    label: "Language",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "This page was machine-translated and is still under review. The German version is authoritative.",

  siteHeader: {
    logoSubtitle: "CMS Template",
    logoAria: "Home",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },

  siteFooter: {
    role: "CMS template with a page builder",
    tagline: "A CMS template with a page builder, blog and event management.",
    sectionPage: "Site",
    sectionLegal: "Contact & legal",
    visdpLabel: "Responsible (V.i.S.d.P.):",
  },

  siteUi: {
    blog: {
      eyebrow: "News",
      heading: "Posts & news.",
      lead: "News and posts.",
      readMore: "Read more",
      minShort: "min",
      readingTime: "min read",
      back: "News",
      empty: "No posts have been published yet.",
    },
    events: {
      backToAll: "All dates",
      upcoming: "Upcoming dates",
      past: "Past dates",
      eyebrowUpcoming: "Coming up",
      eyebrowPast: "In review",
      registrationOpen: "Registration open",
    },
  },

  common: {
    loading: "Loading…",
    back: "Back",
    readMore: "Learn more",
    contact: "Contact",
    home: "Home",
    onThisPage: "On this page",
    pageNav: "Page navigation",
  },

  notFound: {
    errorLabel: "ERROR 404",
    popularPages: "Popular pages",
    backHome: "Back to home",
    contactCta: "Get in touch",
    helpHeading: "Didn't find what you were looking for?",
    helpDirect: "Write to us directly",
    helpText: "Tell us what you're looking for — we're happy to help.",
    navHome: "Home",
    navAbout: "About",
    navTopics: "Blog",
    navContact: "Contact",
  },

  shop: {
    title: "Shop",
    products: "Products",
    intro:
      "High-quality products with transparent pricing and optional discount codes.",
    empty: "No products are available at the moment.",
    inStock: "in stock",
    onOrder: "Made to order",
    soldOut: "Sold out",
    checkout: "Checkout",
    paymentByTransfer: "Payment by bank transfer",
  },

  forms: {
    name: "Name",
    email: "Email",
    password: "Password",
    message: "Message",
    subject: "Subject",
    submit: "Submit",
    send: "Send",
    required: "Required",
    success: "Thank you! Your message has been sent.",
    error: "Something went wrong. Please try again.",
  },

  auth: {
    login: "Log in",
    signUp: "Sign up",
    noAccount: "No account?",
    registerNow: "Register now",
    forgotPassword: "Forgot password?",
  },
};
