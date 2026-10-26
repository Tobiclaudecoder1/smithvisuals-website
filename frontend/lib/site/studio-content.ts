// ---------------------------------------------------------------------------
// Stammdaten des Studios — Kontakt, Kanäle, Region.
//
// Gebraucht von Header, Footer, Kontaktseite, JSON-LD und den CTA-Blöcken.
// Redaktionell editierbar über die Seite „kontakt" (Gruppe `studio`); diese
// Werte sind der Code-Default, wenn dort nichts steht.
// ---------------------------------------------------------------------------

export type StudioContent = {
  name: string;
  owner: string;
  tagline: string;
  email: string;
  phone: string;
  phoneHref: string;
  whatsappHref: string;
  instagramHandle: string;
  instagramHref: string;
  linkedinHref: string;
  street: string;
  city: string;
  region: string;
  vatId: string;
};

export const STUDIO_DEFAULTS: StudioContent = {
  name: "Smith Visuals",
  owner: "Tobiasz Smith",
  tagline: "Cinematic Visuals for Modern Brands",
  email: "info@smithvisuals.de",
  phone: "+49 176 70067578",
  phoneHref: "tel:+4917670067578",
  whatsappHref: "https://wa.me/4917670067578",
  instagramHandle: "@tobysmithvisuals",
  instagramHref: "https://www.instagram.com/tobysmithvisuals/",
  linkedinHref: "https://www.linkedin.com/in/tobiasz-smith-8109a9253/",
  street: "An der Alten Beienburg 16",
  city: "51503 Rösrath",
  region: "Köln · Bonn · NRW",
  vatId: "DE458040026",
};
