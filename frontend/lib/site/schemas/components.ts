// ---------------------------------------------------------------------------
// Editor-Schemas der Code-Komponenten. Quelle der Wahrheit — siehe ./types.ts.
//
// Diese Datei wurde EINMALIG aus den kuratierten `components.props_schema`
// exportiert und ist ab da handgepflegt. `pnpm sync:builder-components`
// schreibt sie in die DB; die Spalte ist damit nur noch Read-Model.
//
// Regeln wie bei den Seiten-Schemas (./types.ts): deutsche `label`, `order` in
// Zehnerschritten, `advanced` fuer Technisches, `itemTitleKey` an jedem
// Repeater. `pnpm check schema-coverage` erzwingt, dass jeder Key aus
// `defaultProps` hier vorkommt.
// ---------------------------------------------------------------------------
import type { BuilderPropsSchema } from "@/lib/page-builder/types";

/** Komponenten-Key → handgeschriebenes Schema. */
export const COMPONENT_SCHEMAS: Record<string, BuilderPropsSchema> = {
  "animated_cta_wave_1": {
    text: {
      type: "text",
      label: "text",
      order: 10,
      defaultValue: "Wave-Animation im Hintergrund, Fokus auf den Call-to-Action.",
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Let's build your next chapter.",
    },
    ctaHref: {
      type: "text",
      label: "ctaHref",
      order: 30,
    },
    ctaLabel: {
      type: "text",
      label: "ctaLabel",
      order: 40,
      defaultValue: "Termin sichern",
    },
  },

  "animated_feature_cards_hover_1": {
    items: {
      type: "repeater",
      label: "items",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "af1",
        },
        text: {
          type: "text",
          label: "text",
          order: 20,
          defaultValue: "System passt sich deinem Alltag an.",
        },
        title: {
          type: "text",
          label: "title",
          order: 30,
          defaultValue: "Adaptive Plan",
        },
      },
    },
  },

  "animated_gallery_parallax_1": {
    images: {
      type: "image_list",
      label: "images",
      order: 10,
    },
  },

  "animated_hero_orbit_1": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Performance without chaos.",
    },
    ctaHref: {
      type: "text",
      label: "ctaHref",
      order: 20,
    },
    ctaLabel: {
      type: "text",
      label: "ctaLabel",
      order: 30,
      defaultValue: "Jetzt starten",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 40,
      defaultValue: "Animated hero mit Orbit-Glow und starker CTA-Achse.",
    },
  },

  "animated_kpi_counter_style_1": {
    items: {
      type: "repeater",
      label: "items",
      order: 10,
      itemSchema: {
        label: {
          type: "text",
          label: "label",
          order: 20,
          defaultValue: "Strength",
        },
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "ak1",
        },
        value: {
          type: "text",
          label: "value",
          order: 30,
          defaultValue: "+37%",
        },
      },
    },
  },

  "animated_steps_glow_1": {
    steps: {
      type: "text_list",
      label: "steps",
      order: 10,
    },
  },

  "announcement_bar": {
    text: {
      type: "text",
      label: "text",
      order: 10,
      defaultValue: "Neue Plätze für April sind frei.",
    },
    linkHref: {
      type: "text",
      label: "linkHref",
      order: 20,
    },
    linkLabel: {
      type: "text",
      label: "linkLabel",
      order: 30,
    },
  },

  "before_after_1": {
    title: {
      type: "text",
      label: "Titel",
      order: 10,
    },
    imageFit: {
      type: "select",
      label: "Bild Anpassung",
      order: 20,
      options: [
        {
          label: "Contain Top (Standard)",
          value: "contain-top",
        },
        {
          label: "Contain",
          value: "contain",
        },
        {
          label: "Cover",
          value: "cover",
        },
      ],
    },
    subtitle: {
      type: "text",
      label: "Untertitel",
      order: 30,
    },
    afterLabel: {
      type: "text",
      label: "Nachher Label",
      order: 40,
    },
    beforeLabel: {
      type: "text",
      label: "Vorher Label",
      order: 50,
    },
    afterMetrics: {
      type: "text_list",
      label: "Nachher Metriken (Liste)",
      order: 60,
    },
    feedbackText: {
      type: "html",
      label: "Feedback Text (HTML)",
      order: 70,
    },
    afterImageSrc: {
      type: "image",
      label: "Nachher Bild",
      order: 80,
    },
    beforeMetrics: {
      type: "text_list",
      label: "Vorher Metriken (Liste)",
      order: 90,
    },
    feedbackLabel: {
      type: "text",
      label: "Feedback Label",
      order: 100,
    },
    beforeImageSrc: {
      type: "image",
      label: "Vorher Bild",
      order: 110,
    },
    initialSliderPosition: {
      type: "number",
      label: "Slider Startposition (%)",
      order: 120,
    },
  },

  "before_after_grid_1": {
    items: {
      type: "repeater",
      label: "Transformationen",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "ID (eindeutig)",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        ctaHref: {
          type: "text",
          label: "CTA Link",
          order: 30,
        },
        ctaLabel: {
          type: "text",
          label: "CTA Label",
          order: 40,
        },
        subtitle: {
          type: "text",
          label: "Untertitel",
          order: 50,
        },
        afterLabel: {
          type: "text",
          label: "Nachher Label",
          order: 60,
        },
        beforeLabel: {
          type: "text",
          label: "Vorher Label",
          order: 70,
        },
        afterMetrics: {
          type: "text_list",
          label: "Nachher Metriken (Liste)",
          order: 80,
        },
        feedbackText: {
          type: "html",
          label: "Feedback Text (HTML)",
          order: 90,
        },
        afterImageSrc: {
          type: "image",
          label: "Nachher Bild",
          order: 100,
        },
        beforeMetrics: {
          type: "text_list",
          label: "Vorher Metriken (Liste)",
          order: 110,
        },
        feedbackLabel: {
          type: "text",
          label: "Feedback Label",
          order: 120,
        },
        beforeImageSrc: {
          type: "image",
          label: "Vorher Bild",
          order: 130,
        },
      },
    },
    _g4_image: {
      type: "group",
      label: "Bild",
      order: 20,
      flat: true,
      schema: {
        imageFit: {
          type: "select",
          label: "Bild Anpassung",
          order: 10,
          options: [
            {
              label: "Contain Top (Standard)",
              value: "contain-top",
            },
            {
              label: "Contain",
              value: "contain",
            },
            {
              label: "Cover",
              value: "cover",
            },
          ],
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 30,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 40,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "blog_teaser_grid_1": {
    posts: {
      type: "repeater",
      label: "posts",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "b1",
        },
        href: {
          type: "text",
          label: "href",
          order: 20,
        },
        title: {
          type: "text",
          label: "title",
          order: 30,
          defaultValue: "Mehr Energie im Alltag",
        },
        teaser: {
          type: "text",
          label: "teaser",
          order: 40,
          defaultValue: "3 konkrete Stellschrauben für diese Woche.",
        },
      },
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Fresh Insights",
    },
  },

  "card_grid_1": {
    items: {
      type: "repeater",
      label: "Cards",
      order: 10,
      itemSchema: {
        description: {
          type: "longtext",
          label: "Beschreibung",
          order: 130,
        },
        id: {
          type: "text",
          label: "ID (eindeutig)",
          order: 10,
        },
        icon: {
          type: "text",
          label: "Icon (Emoji)",
          order: 20,
        },
        badge: {
          type: "text",
          label: "Badge",
          order: 30,
        },
        price: {
          type: "text",
          label: "Preis",
          order: 40,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 50,
        },
        ctaHref: {
          type: "text",
          label: "CTA URL",
          order: 60,
        },
        ctaLabel: {
          type: "text",
          label: "CTA Text",
          order: 70,
        },
        features: {
          type: "text_list",
          label: "Features",
          order: 80,
        },
        imageAlt: {
          type: "text",
          label: "Bild Alt-Text",
          order: 90,
        },
        imageSrc: {
          type: "image",
          label: "Card-Bild",
          order: 100,
        },
        subtitle: {
          type: "text",
          label: "Untertitel",
          order: 110,
        },
        priceNote: {
          type: "text",
          label: "Preis-Hinweis",
          order: 120,
        },
        highlighted: {
          type: "boolean",
          label: "Hervorgehoben?",
          order: 140,
        },
        imageObjectPosition: {
          type: "text",
          label: "Bild-Fokuspunkt",
          order: 150,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 20,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Abschnitt Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "text",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g6_layout: {
      type: "group",
      label: "Layout",
      order: 30,
      flat: true,
      schema: {
        gap: {
          type: "select",
          label: "Abstand",
          order: 10,
          options: [
            {
              label: "Klein",
              value: "sm",
            },
            {
              label: "Mittel",
              value: "md",
            },
            {
              label: "Groß",
              value: "lg",
            },
          ],
        },
        columns: {
          type: "select",
          label: "Spalten",
          order: 20,
          options: [
            {
              label: "2 Spalten",
              value: "2",
            },
            {
              label: "3 Spalten",
              value: "3",
            },
            {
              label: "4 Spalten",
              value: "4",
            },
          ],
        },
        variant: {
          type: "select",
          label: "Card-Stil",
          order: 30,
          options: [
            {
              label: "Standard",
              value: "default",
            },
            {
              label: "Bordered",
              value: "bordered",
            },
            {
              label: "Elevated (Schatten)",
              value: "elevated",
            },
          ],
        },
        headerAlign: {
          type: "select",
          label: "Header-Ausrichtung",
          order: 40,
          options: [
            {
              label: "Links",
              value: "left",
            },
            {
              label: "Zentriert",
              value: "center",
            },
            {
              label: "Rechts",
              value: "right",
            },
          ],
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 40,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "checklist": {
    items: {
      type: "text_list",
      label: "items",
      order: 10,
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Das bekommst du",
    },
  },

  "coach_intro_1": {
    badges: {
      type: "repeater",
      label: "Badges",
      order: 30,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        text: {
          type: "text",
          label: "Text",
          order: 20,
        },
        subtext: {
          type: "text",
          label: "Subtext",
          order: 30,
        },
        position: {
          type: "select",
          label: "Position",
          order: 40,
          options: [
            {
              label: "Oben Rechts",
              value: "top-right",
            },
            {
              label: "Unten Links",
              value: "bottom-left",
            },
            {
              label: "Unten Rechts",
              value: "bottom-right",
            },
          ],
        },
      },
    },
    _g5_cta: {
      type: "group",
      label: "Call-to-Action",
      order: 40,
      flat: true,
      schema: {
        primaryCtaHref: {
          type: "text",
          label: "Primär CTA Link",
          order: 10,
        },
        primaryCtaLabel: {
          type: "text",
          label: "Primär CTA Label",
          order: 20,
        },
        secondaryCtaHref: {
          type: "text",
          label: "Sekundär CTA Link",
          order: 30,
        },
        secondaryCtaLabel: {
          type: "text",
          label: "Sekundär CTA Label",
          order: 40,
        },
      },
    },
    _g4_image: {
      type: "group",
      label: "Bild",
      order: 90,
      flat: true,
      schema: {
        imageAlt: {
          type: "text",
          label: "Bild Alt-Text",
          order: 10,
        },
        imageSrc: {
          type: "image",
          label: "Bild",
          order: 20,
        },
        imageObjectFit: {
          type: "select",
          label: "Bild Anpassung",
          order: 30,
          options: [
            {
              label: "Cover (Standard)",
              value: "cover",
            },
            {
              label: "Contain",
              value: "contain",
            },
            {
              label: "Fill",
              value: "fill",
            },
          ],
        },
        imageObjectPosition: {
          type: "text",
          label: "Bild Position (z.B. center center)",
          order: 40,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 100,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        description: {
          type: "longtext",
          label: "Beschreibung",
          order: 40,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g6_layout: {
      type: "group",
      label: "Layout",
      order: 110,
      flat: true,
      schema: {
        imageMaxWidthMobile: {
          type: "text",
          label: "Bild Max-Breite Mobile (z.B. 280px, 100%)",
          order: 10,
        },
        imageMaxWidthDesktop: {
          type: "text",
          label: "Bild Max-Breite Desktop (z.B. none, 400px)",
          order: 20,
        },
      },
    },
    _g3_content: {
      type: "group",
      label: "Inhalt",
      order: 130,
      flat: true,
      schema: {
        features: {
          type: "text_list",
          label: "Features (Liste)",
          order: 10,
        },
        highlights: {
          type: "text_list",
          label: "Highlights (Liste)",
          order: 20,
        },
        socialProofCount: {
          type: "text",
          label: "Social Proof Anzahl (z.B. 100+)",
          order: 30,
        },
        socialProofLabel: {
          type: "text",
          label: "Social Proof Label",
          order: 40,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 150,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
    socialProofAvatars: {
      type: "repeater",
      label: "Social Proof Avatare",
      order: 230,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        alt: {
          type: "text",
          label: "Alt-Text",
          order: 20,
        },
        src: {
          type: "image",
          label: "Bild",
          order: 30,
        },
        objectFit: {
          type: "select",
          label: "Anpassung",
          order: 40,
          options: [
            {
              label: "Cover",
              value: "cover",
            },
            {
              label: "Contain",
              value: "contain",
            },
            {
              label: "Fill",
              value: "fill",
            },
          ],
        },
      },
    },
  },

  "app_showcase_1": {
    _g5_cta: {
      type: "group",
      label: "Call-to-Action",
      order: 10,
      flat: true,
      schema: {
        ctaHref: {
          type: "text",
          label: "CTA Link",
          order: 10,
        },
        ctaLabel: {
          type: "text",
          label: "CTA Label",
          order: 20,
        },
      },
    },
    features: {
      type: "repeater",
      label: "Features",
      order: 20,
      itemSchema: {
        description: {
          type: "text",
          label: "Beschreibung",
          order: 40,
        },
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        icon: {
          type: "text",
          label: "Icon Name",
          order: 20,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 30,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 30,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        appName: {
          type: "text",
          label: "App Name",
          order: 30,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 40,
        },
      },
    },
    _g6_layout: {
      type: "group",
      label: "Layout",
      order: 40,
      flat: true,
      schema: {
        usePhoneFrame: {
          type: "boolean",
          label: "Phone Frame anzeigen",
          order: 10,
        },
      },
    },
    mockImages: {
      type: "image_list",
      label: "App Screenshots",
      order: 50,
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 60,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "audience_segments_1": {
    items: {
      type: "repeater",
      label: "Zielgruppen",
      order: 10,
      itemSchema: {
        description: {
          type: "longtext",
          label: "Beschreibung",
          order: 50,
        },
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        badge: {
          type: "text",
          label: "Badge",
          order: 20,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 30,
        },
        bullets: {
          type: "text_list",
          label: "Bullet-Punkte",
          order: 40,
        },
      },
    },
    _g5_cta: {
      type: "group",
      label: "Call-to-Action",
      order: 20,
      flat: true,
      schema: {
        ctaHref: {
          type: "text",
          label: "CTA Link",
          order: 10,
        },
        ctaLabel: {
          type: "text",
          label: "CTA Label",
          order: 20,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 30,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 40,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "contact_card_map_1": {
    hours: {
      type: "text",
      label: "hours",
      order: 10,
      defaultValue: "Mo-Fr 08:00-20:00",
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Visit or connect digitally.",
    },
    address: {
      type: "text",
      label: "address",
      order: 30,
      defaultValue: "Musterstraße 1, 12345 Musterstadt",
    },
    ctaHref: {
      type: "text",
      label: "ctaHref",
      order: 40,
    },
    mapHref: {
      type: "text",
      label: "mapHref",
      order: 50,
    },
    ctaLabel: {
      type: "text",
      label: "ctaLabel",
      order: 60,
      defaultValue: "Kontakt starten",
    },
  },

  "contact_cta_card": {
    text: {
      type: "text",
      label: "text",
      order: 10,
      defaultValue: "Schick mir deine Anfrage und wir planen den ersten Schritt.",
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Lass uns starten",
    },
    buttonHref: {
      type: "text",
      label: "buttonHref",
      order: 30,
    },
    buttonLabel: {
      type: "text",
      label: "buttonLabel",
      order: 40,
      defaultValue: "Kontakt aufnehmen",
    },
  },

  "contact_form_view_1": {
    theme: {
      type: "text",
      label: "theme",
      order: 10,
      defaultValue: "sage",
    },
    formKey: {
      type: "text",
      label: "formKey",
      order: 20,
      defaultValue: "landing_contact",
    },
    fallbackTitle: {
      type: "text",
      label: "fallbackTitle",
      order: 30,
      defaultValue: "Schreib mir eine Nachricht",
    },
    fieldsPerStep: {
      type: "number",
      label: "fieldsPerStep",
      order: 40,
      defaultValue: 8,
    },
    enableMultiStep: {
      type: "boolean",
      label: "enableMultiStep",
      order: 50,
      defaultValue: true,
    },
    multiStepMinFields: {
      type: "number",
      label: "multiStepMinFields",
      order: 60,
      defaultValue: 12,
    },
    fallbackDescription: {
      type: "text",
      label: "fallbackDescription",
      order: 70,
      defaultValue: "Ich melde mich schnell bei dir zurück.",
    },
  },

  "contact_section_1": {
    _g4_image: {
      type: "group",
      label: "Bild",
      order: 10,
      flat: true,
      schema: {
        imageAlt: {
          type: "text",
          label: "Bild Alt-Text",
          order: 10,
        },
        imageSrc: {
          type: "image",
          label: "Bild",
          order: 20,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 20,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g3_content: {
      type: "group",
      label: "Inhalt",
      order: 30,
      flat: true,
      schema: {
        formKey: {
          type: "text",
          label: "Formular Key",
          order: 10,
        },
        formTheme: {
          type: "select",
          label: "Formular Theme",
          order: 20,
          options: [
            {
              label: "Sage",
              value: "sage",
            },
            {
              label: "Dark",
              value: "dark",
            },
            {
              label: "Light",
              value: "light",
            },
          ],
        },
        formFieldsPerStep: {
          type: "number",
          label: "Felder pro Step",
          order: 30,
        },
        formEnableMultiStep: {
          type: "boolean",
          label: "Multi-Step Formular",
          order: 40,
        },
        formMultiStepMinFields: {
          type: "number",
          label: "Min. Felder für Multi-Step",
          order: 50,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 40,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "content_block_1": {
    label: {
      type: "text",
      label: "Über-Zeile",
      order: 10,
    },
    title: {
      type: "text",
      label: "Überschrift",
      order: 20,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 30,
    },
    body: {
      type: "longtext",
      label: "Fließtext",
      order: 40,
      description: "Der eigentliche Textabschnitt unter der Überschrift.",
    },
    alignment: {
      type: "select",
      label: "Ausrichtung",
      order: 50,
      options: [
        {
          label: "Linksbündig",
          value: "left",
        },
        {
          label: "Zentriert",
          value: "center",
        },
      ],
    },
    maxWidth: {
      type: "select",
      label: "Textbreite",
      order: 60,
      advanced: true,
      options: [
        {
          label: "Schmal",
          value: "sm",
        },
        {
          label: "Mittel",
          value: "md",
        },
        {
          label: "Breit",
          value: "lg",
        },
        {
          label: "Sehr breit",
          value: "xl",
        },
      ],
    },
  },

  "countdown_timer_1": {
    label: {
      type: "text",
      label: "Über-Zeile",
      order: 10,
    },
    title: {
      type: "text",
      label: "Überschrift",
      order: 20,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 30,
    },
    targetDate: {
      type: "text",
      label: "Zieldatum",
      order: 40,
      description: "ISO-Datum, z. B. 2026-12-24T18:00:00. Bis dahin läuft der Countdown.",
    },
    expiredMessage: {
      type: "text",
      label: "Text nach Ablauf",
      order: 50,
    },
    ctaLabel: {
      type: "text",
      label: "Button-Beschriftung",
      order: 60,
    },
    ctaHref: {
      type: "text",
      label: "Button-Ziel",
      order: 70,
    },
  },

  "cta_banner_glass_1": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Bereit für dein nächstes Level?",
    },
    ctaHref: {
      type: "text",
      label: "ctaHref",
      order: 20,
    },
    ctaLabel: {
      type: "text",
      label: "ctaLabel",
      order: 30,
      defaultValue: "Jetzt Erstgespräch sichern",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 40,
      defaultValue: "Starte mit einem klaren Blueprint statt Trial-and-Error.",
    },
  },

  "cta_strip": {
    text: {
      type: "text",
      label: "text",
      order: 10,
      defaultValue: "Bereit für den nächsten Schritt?",
    },
    buttonHref: {
      type: "text",
      label: "buttonHref",
      order: 20,
    },
    buttonLabel: {
      type: "text",
      label: "buttonLabel",
      order: 30,
      defaultValue: "Jetzt starten",
    },
  },

  "custom_html": {
    html: {
      type: "longtext",
      label: "html",
      order: 10,
      defaultValue: "<section class=\"rounded-xl border border-border bg-card p-4\"><h3 class=\"text-xl font-semibold\">Custom HTML</h3><p class=\"mt-2 text-sm text-muted-foreground\">Bearbeite das HTML im Prop <code>html</code>.</p></section>",
    },
  },

  "cv_timeline_1": {
    label: {
      type: "text",
      label: "Label",
      order: 20,
    },
    items: {
      type: "repeater",
      label: "Timeline Einträge",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        year: {
          type: "text",
          label: "Jahr",
          order: 20,
        },
        badge: {
          type: "text",
          label: "Badge",
          order: 30,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 40,
        },
        subtitle: {
          type: "text",
          label: "Untertitel",
          order: 50,
        },
        highlight: {
          type: "boolean",
          label: "Hervorgehoben",
          order: 60,
        },
        period: {
          type: "text",
          label: "Zeitraum",
          order: 70,
        },
        organization: {
          type: "text",
          label: "Organisation",
          order: 80,
        },
        description: {
          type: "longtext",
          label: "Beschreibung",
          order: 90,
        },
        tags: {
          type: "text_list",
          label: "Schlagworte",
          order: 100,
        }
      },
    },
    title: {
      type: "text",
      label: "Titel",
      order: 30,
    },
    profile: {
      type: "group",
      label: "Profil",
      order: 40,
      schema: {
        name: {
          type: "text",
          label: "Name",
          order: 10,
        },
        role: {
          type: "text",
          label: "Rolle",
          order: 20,
        },
        since: {
          type: "text",
          label: "Seit (z.B. 2018)",
          order: 30,
        },
        imgAlt: {
          type: "text",
          label: "Profilbild Alt",
          order: 40,
        },
        imgSrc: {
          type: "image",
          label: "Profilbild",
          order: 50,
        },
        badge: {
          type: "text",
          label: "Badge",
          order: 60,
        },
        intro: {
          type: "longtext",
          label: "Kurzvorstellung",
          order: 70,
        },
        imageSrc: {
          type: "image",
          label: "Bild",
          order: 80,
        },
        ctaLabel: {
          type: "text",
          label: "Button-Beschriftung",
          order: 90,
        },
        ctaHref: {
          type: "text",
          label: "Button-Ziel",
          order: 100,
        }
      },
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 50,
    },
  },

  "divider_section_1": {
    style: {
      type: "text",
      label: "style",
      order: 10,
      defaultValue: "line",
    },
    height: {
      type: "text",
      label: "height",
      order: 20,
      defaultValue: "md",
    },
  },

  "divider_spacer": {
    label: {
      type: "text",
      label: "label",
      order: 10,
      defaultValue: "Neue Sektion",
    },
    height: {
      type: "number",
      label: "height",
      order: 20,
      defaultValue: 32,
    },
  },

  "event_list_view_1": {
    label: {
      type: "text",
      label: "Über-Zeile",
      order: 10,
    },
    title: {
      type: "text",
      label: "Überschrift",
      order: 20,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 30,
    },
    events: {
      type: "repeater",
      label: "Termine",
      order: 40,
      itemTitleKey: "name",
      itemSchema: {
        name: {
          type: "text",
          label: "Titel des Termins",
          order: 10,
        },
        date: {
          type: "text",
          label: "Datum",
          order: 20,
          description: "ISO-Datum, z. B. 2026-09-01.",
        },
        location: {
          type: "text",
          label: "Ort",
          order: 30,
        },
        price: {
          type: "text",
          label: "Preis",
          order: 40,
        },
        registrationType: {
          type: "text",
          label: "Art der Anmeldung",
          order: 50,
          advanced: true,
        },
        ctaLabel: {
          type: "text",
          label: "Button-Beschriftung",
          order: 60,
        },
        ctaHref: {
          type: "text",
          label: "Button-Ziel",
          order: 70,
        },
        imageUrl: {
          type: "image",
          label: "Bild",
          order: 80,
        },
      },
    },
  },

  "faq_1": {
    items: {
      type: "repeater",
      label: "FAQ Einträge",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        answer: {
          type: "longtext",
          label: "Antwort",
          order: 20,
        },
        question: {
          type: "text",
          label: "Frage",
          order: 30,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 20,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 30,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "faq_compact": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Kurz beantwortet",
    },
    questions: {
      type: "text_list",
      label: "questions",
      order: 20,
    },
  },

  "faq_split_1": {
    intro: {
      type: "text",
      label: "intro",
      order: 10,
      defaultValue: "Kurz, konkret und ohne Marketing-Sprech.",
    },
    items: {
      type: "repeater",
      label: "items",
      order: 20,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "q1",
        },
        answer: {
          type: "text",
          label: "answer",
          order: 20,
          defaultValue: "In der Regel innerhalb weniger Tage nach dem Kickoff.",
        },
        question: {
          type: "text",
          label: "question",
          order: 30,
          defaultValue: "Wie schnell starten wir?",
        },
      },
    },
    title: {
      type: "text",
      label: "title",
      order: 30,
      defaultValue: "Fragen, die oft kommen.",
    },
  },

  "feature_bento_1": {
    label: {
      type: "text",
      label: "label",
      order: 20,
      defaultValue: "Features",
    },
    items: {
      type: "repeater",
      label: "items",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "f1",
        },
        text: {
          type: "text",
          label: "text",
          order: 20,
          defaultValue: "Check-ins, Kennzahlen und Updates in einem System.",
        },
        badge: {
          type: "text",
          label: "badge",
          order: 30,
          defaultValue: "Core",
        },
        title: {
          type: "text",
          label: "title",
          order: 40,
          defaultValue: "Smart Tracking",
        },
      },
    },
    title: {
      type: "text",
      label: "title",
      order: 30,
      defaultValue: "Ein modernes Setup für messbaren Progress.",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 40,
      defaultValue: "Bento-Layout mit klaren Karten für starke Scannability.",
    },
  },

  "feature_grid": {
    items: {
      type: "text_list",
      label: "items",
      order: 10,
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Darum funktioniert es",
    },
  },

  "fixed_section_jump": {
    items: {
      type: "repeater",
      label: "Sprungziele",
      order: 10,
      itemSchema: {
        label: {
          type: "text",
          label: "Label",
          order: 20,
        },
        key: {
          type: "text",
          label: "Schlüssel (section id)",
          order: 10,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 20,
      flat: true,
      schema: {
        title: {
          type: "text",
          label: "Titel",
          order: 10,
        },
        offsetTop: {
          type: "number",
          label: "Offset oben (px)",
          order: 20,
        },
        buttonLabel: {
          type: "text",
          label: "Button Label",
          order: 30,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 30,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "gallery_grid_modern_1": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Visual Proof",
    },
    images: {
      type: "image_list",
      label: "images",
      order: 20,
    },
  },

  "gallery_masonry": {
    images: {
      type: "image_list",
      label: "images",
      order: 10,
    },
  },

  "headline": {
    content: {
      type: "text",
      label: "content",
      order: 10,
      defaultValue: "Neue Headline",
    },
  },

  "hero_1": {
    _g5_cta: {
      type: "group",
      label: "Call-to-Action",
      order: 10,
      flat: true,
      schema: {
        scrollCtaHref: {
          type: "text",
          label: "Scroll CTA Link",
          order: 10,
        },
        primaryCtaHref: {
          type: "text",
          label: "Primär CTA Link",
          order: 20,
        },
        scrollCtaLabel: {
          type: "text",
          label: "Scroll CTA Label",
          order: 30,
        },
        primaryCtaLabel: {
          type: "text",
          label: "Primär CTA Label",
          order: 40,
        },
        secondaryCtaHref: {
          type: "text",
          label: "Sekundär CTA Link",
          order: 50,
        },
        secondaryCtaLabel: {
          type: "text",
          label: "Sekundär CTA Label",
          order: 60,
        },
      },
    },
    _g4_image: {
      type: "group",
      label: "Bild",
      order: 20,
      flat: true,
      schema: {
        backgroundMediaAlt: {
          type: "text",
          label: "Hintergrund Alt-Text",
          order: 10,
        },
        backgroundMediaSrc: {
          type: "image",
          label: "Hintergrund Bild/Video",
          order: 20,
        },
        backgroundMediaType: {
          type: "select",
          label: "Hintergrund Medientyp",
          order: 30,
          options: [
            {
              label: "Automatisch",
              value: "auto",
            },
            {
              label: "Bild",
              value: "image",
            },
            {
              label: "Video",
              value: "video",
            },
          ],
        },
        backgroundMediaObjectPosition: {
          type: "text",
          label: "Hintergrund Position (z.B. center center)",
          order: 40,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 30,
      flat: true,
      schema: {
        eyebrow: {
          type: "text",
          label: "Eyebrow",
          order: 10,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 20,
        },
        titleLine1: {
          type: "text",
          label: "Titel Zeile 1",
          order: 30,
        },
        titleLine2: {
          type: "text",
          label: "Titel Zeile 2",
          order: 40,
        },
        scrollEyebrow: {
          type: "text",
          label: "Scroll Eyebrow",
          order: 50,
        },
        scrollSubtitle: {
          type: "longtext",
          label: "Scroll Untertitel",
          order: 60,
        },
        scrollTitleLine1: {
          type: "text",
          label: "Scroll Titel Zeile 1",
          order: 70,
        },
        scrollTitleLine2: {
          type: "text",
          label: "Scroll Titel Zeile 2",
          order: 80,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 40,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "hero_1_withform": {
    eyebrow: {
      type: "text",
      label: "eyebrow",
      order: 10,
    },
    formKey: {
      type: "text",
      label: "formKey",
      order: 20,
      defaultValue: "hero_contact_quick",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 30,
    },
    formTheme: {
      type: "text",
      label: "formTheme",
      order: 40,
      defaultValue: "hero",
    },
    titleLine1: {
      type: "text",
      label: "titleLine1",
      order: 50,
    },
    titleLine2: {
      type: "text",
      label: "titleLine2",
      order: 60,
    },
    scrollCtaHref: {
      type: "text",
      label: "scrollCtaHref",
      order: 70,
    },
    scrollEyebrow: {
      type: "text",
      label: "scrollEyebrow",
      order: 80,
    },
    primaryCtaHref: {
      type: "text",
      label: "primaryCtaHref",
      order: 90,
    },
    scrollCtaLabel: {
      type: "text",
      label: "scrollCtaLabel",
      order: 100,
    },
    scrollSubtitle: {
      type: "text",
      label: "scrollSubtitle",
      order: 110,
    },
    primaryCtaLabel: {
      type: "text",
      label: "primaryCtaLabel",
      order: 120,
    },
    scrollTitleLine1: {
      type: "text",
      label: "scrollTitleLine1",
      order: 130,
    },
    scrollTitleLine2: {
      type: "text",
      label: "scrollTitleLine2",
      order: 140,
    },
    secondaryCtaHref: {
      type: "text",
      label: "secondaryCtaHref",
      order: 150,
    },
    formFieldsPerStep: {
      type: "number",
      label: "formFieldsPerStep",
      order: 160,
      defaultValue: 6,
    },
    secondaryCtaLabel: {
      type: "text",
      label: "secondaryCtaLabel",
      order: 170,
    },
    backgroundMediaAlt: {
      type: "color",
      label: "backgroundMediaAlt",
      order: 180,
      defaultValue: "Hero",
    },
    backgroundMediaSrc: {
      type: "image",
      label: "backgroundMediaSrc",
      order: 190,
      defaultValue: "",
    },
    backgroundMediaType: {
      type: "color",
      label: "backgroundMediaType",
      order: 200,
      defaultValue: "auto",
    },
    formEnableMultiStep: {
      type: "boolean",
      label: "formEnableMultiStep",
      order: 210,
      defaultValue: true,
    },
    formMultiStepMinFields: {
      type: "number",
      label: "formMultiStepMinFields",
      order: 220,
      defaultValue: 10,
    },
  },

  "hero_2": {
    label: {
      type: "text",
      label: "label",
      order: 20,
      defaultValue: "Hero 2",
    },
    id: {
      type: "text",
      label: "id",
      order: 10,
      defaultValue: "pricing",
    },
    title: {
      type: "text",
      label: "title",
      order: 30,
      defaultValue: "Struktur statt Zufall.",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 40,
      defaultValue: "Vom ersten Gespräch bis zum Ergebnis: du bekommst einen klaren Ablauf, direkte Rückmeldung und volle Transparenz.",
    },
    highlights: {
      type: "repeater",
      label: "highlights",
      order: 50,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "step-1",
        },
        text: {
          type: "text",
          label: "text",
          order: 20,
          defaultValue: "Klare Standortbestimmung, damit du mit einem präzisen Plan startest.",
        },
        title: {
          type: "text",
          label: "title",
          order: 30,
          defaultValue: "Analyse",
        },
      },
    },
    primaryCtaHref: {
      type: "text",
      label: "primaryCtaHref",
      order: 60,
    },
    primaryCtaLabel: {
      type: "text",
      label: "primaryCtaLabel",
      order: 70,
      defaultValue: "Erstgespräch sichern",
    },
    secondaryCtaHref: {
      type: "text",
      label: "secondaryCtaHref",
      order: 80,
    },
    secondaryCtaLabel: {
      type: "text",
      label: "secondaryCtaLabel",
      order: 90,
      defaultValue: "AGB ansehen",
    },
  },

  "hero_3": {
    id: {
      type: "text",
      label: "id",
      order: 10,
      defaultValue: "home",
    },
    badge: {
      type: "text",
      label: "badge",
      order: 20,
      defaultValue: "Hero 3",
    },
    title: {
      type: "text",
      label: "title",
      order: 30,
      defaultValue: "Klarer Plan. Starker Look. Null Chaos.",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 40,
      defaultValue: "Ein fokussierter Einstieg für Landing Pages mit starker Bildfläche und klarer CTA-Hierarchie.",
    },
    primaryCtaHref: {
      type: "text",
      label: "primaryCtaHref",
      order: 50,
    },
    primaryCtaLabel: {
      type: "text",
      label: "primaryCtaLabel",
      order: 60,
      defaultValue: "Jetzt starten",
    },
    secondaryCtaHref: {
      type: "text",
      label: "secondaryCtaHref",
      order: 70,
    },
    secondaryCtaLabel: {
      type: "text",
      label: "secondaryCtaLabel",
      order: 80,
      defaultValue: "Pakete ansehen",
    },
    backgroundImageSrc: {
      type: "image",
      label: "backgroundImageSrc",
      order: 90,
      defaultValue: "",
    },
  },

  "hero_4": {
    label: {
      type: "text",
      label: "label",
      order: 20,
      defaultValue: "Hero 4",
    },
    id: {
      type: "text",
      label: "id",
      order: 10,
      defaultValue: "home",
    },
    stats: {
      type: "repeater",
      label: "stats",
      order: 30,
      itemSchema: {
        label: {
          type: "text",
          label: "label",
          order: 20,
          defaultValue: "Clients",
        },
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "hero4-s1",
        },
        value: {
          type: "text",
          label: "value",
          order: 30,
          defaultValue: "250+",
        },
      },
    },
    title: {
      type: "text",
      label: "title",
      order: 40,
      defaultValue: "Performance startet mit Struktur.",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 50,
      defaultValue: "Starker Intro-Hero mit KPI-Leiste für schnelle Vertrauenssignale.",
    },
    primaryCtaHref: {
      type: "text",
      label: "primaryCtaHref",
      order: 60,
    },
    primaryCtaLabel: {
      type: "text",
      label: "primaryCtaLabel",
      order: 70,
      defaultValue: "Termin sichern",
    },
    secondaryCtaHref: {
      type: "text",
      label: "secondaryCtaHref",
      order: 80,
    },
    secondaryCtaLabel: {
      type: "text",
      label: "secondaryCtaLabel",
      order: 90,
      defaultValue: "Mehr erfahren",
    },
  },

  "hero_5": {
    label: {
      type: "text",
      label: "label",
      order: 20,
      defaultValue: "Hero 5",
    },
    id: {
      type: "text",
      label: "id",
      order: 10,
      defaultValue: "home",
    },
    title: {
      type: "text",
      label: "title",
      order: 30,
      defaultValue: "Mehr Progress. Weniger Reibung.",
    },
    bullets: {
      type: "text_list",
      label: "bullets",
      order: 40,
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 50,
      defaultValue: "Hero mit klarem Benefit-Stack für direkte Conversion.",
    },
    primaryCtaHref: {
      type: "text",
      label: "primaryCtaHref",
      order: 60,
    },
    primaryCtaLabel: {
      type: "text",
      label: "primaryCtaLabel",
      order: 70,
      defaultValue: "Jetzt anfragen",
    },
    secondaryCtaHref: {
      type: "text",
      label: "secondaryCtaHref",
      order: 80,
    },
    secondaryCtaLabel: {
      type: "text",
      label: "secondaryCtaLabel",
      order: 90,
      defaultValue: "Preise",
    },
  },

  "hero_6": {
    id: {
      type: "text",
      label: "id",
      order: 10,
      defaultValue: "home",
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "System statt Zufall im Aufbau.",
    },
    pretitle: {
      type: "text",
      label: "pretitle",
      order: 30,
      defaultValue: "Hero 6",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 40,
      defaultValue: "Split Hero mit Content-Panel für Story + CTA in einem Screen.",
    },
    panelText: {
      type: "text",
      label: "panelText",
      order: 50,
      defaultValue: "Check-ins, Plananpassung und Prioritäten in einem klaren Ablauf.",
    },
    panelTitle: {
      type: "text",
      label: "panelTitle",
      order: 60,
      defaultValue: "Weekly Focus Panel",
    },
    panelImageSrc: {
      type: "image",
      label: "panelImageSrc",
      order: 70,
      defaultValue: "",
    },
    primaryCtaHref: {
      type: "text",
      label: "primaryCtaHref",
      order: 80,
    },
    primaryCtaLabel: {
      type: "text",
      label: "primaryCtaLabel",
      order: 90,
      defaultValue: "Strategy Call starten",
    },
  },

  "hero_7": {
    id: {
      type: "text",
      label: "id",
      order: 10,
      defaultValue: "home",
    },
    badge: {
      type: "text",
      label: "badge",
      order: 20,
      defaultValue: "Hero 7",
    },
    cards: {
      type: "repeater",
      label: "cards",
      order: 30,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "hero7-c1",
        },
        text: {
          type: "text",
          label: "text",
          order: 20,
          defaultValue: "Status klar erfassen und Prioritäten definieren.",
        },
        title: {
          type: "text",
          label: "title",
          order: 30,
          defaultValue: "Analyse",
        },
      },
    },
    title: {
      type: "text",
      label: "title",
      order: 40,
      defaultValue: "Scale deinen Fortschritt mit einem klaren System.",
    },
    ctaHref: {
      type: "text",
      label: "ctaHref",
      order: 50,
    },
    ctaLabel: {
      type: "text",
      label: "ctaLabel",
      order: 60,
      defaultValue: "Jetzt loslegen",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 70,
      defaultValue: "Modulare Hero-Variante mit Card-Raster für schnelle Orientierung.",
    },
  },

  "image": {
    alt: {
      type: "text",
      label: "alt",
      order: 10,
      defaultValue: "Builder image",
    },
    src: {
      type: "image",
      label: "src",
      order: 20,
      defaultValue: "",
    },
  },

  "image_text_split_1": {
    label: {
      type: "text",
      label: "Über-Zeile",
      order: 10,
    },
    title: {
      type: "text",
      label: "Überschrift",
      order: 20,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 30,
    },
    body: {
      type: "longtext",
      label: "Fließtext",
      order: 40,
    },
    features: {
      type: "text_list",
      label: "Aufzählungspunkte",
      order: 50,
    },
    primaryCtaLabel: {
      type: "text",
      label: "Button-Beschriftung",
      order: 60,
    },
    primaryCtaHref: {
      type: "text",
      label: "Button-Ziel",
      order: 70,
    },
    imageSrc: {
      type: "image",
      label: "Bild",
      order: 80,
    },
    imageAlt: {
      type: "text",
      label: "Alt-Text des Bildes",
      order: 90,
      advanced: true,
    },
    imagePosition: {
      type: "select",
      label: "Bildseite",
      order: 100,
      options: [
        {
          label: "Bild links",
          value: "left",
        },
        {
          label: "Bild rechts",
          value: "right",
        },
      ],
    },
  },

  "instagram_grid_1": {
    images: {
      type: "repeater",
      label: "Bilder",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        alt: {
          type: "text",
          label: "Alt-Text",
          order: 20,
        },
        src: {
          type: "image",
          label: "Bild",
          order: 30,
        },
        caption: {
          type: "text",
          label: "Beschriftung",
          order: 40,
        },
      },
    },
    _g5_cta: {
      type: "group",
      label: "Call-to-Action",
      order: 20,
      flat: true,
      schema: {
        ctaHref: {
          type: "text",
          label: "CTA Link",
          order: 10,
        },
        ctaLabel: {
          type: "text",
          label: "CTA Label",
          order: 20,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 30,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        handle: {
          type: "text",
          label: "Handle",
          order: 30,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 40,
        },
        profileHref: {
          type: "text",
          label: "Profil Link",
          order: 50,
        },
      },
    },
    _g6_layout: {
      type: "group",
      label: "Layout",
      order: 40,
      flat: true,
      schema: {
        autoScrollInterval: {
          type: "number",
          label: "Auto-Scroll Intervall (ms)",
          order: 10,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 50,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "kpi_grid_1": {
    items: {
      type: "repeater",
      label: "KPI Einträge",
      order: 10,
      itemSchema: {
        label: {
          type: "text",
          label: "Label",
          order: 20,
        },
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        value: {
          type: "text",
          label: "Wert (z.B. 100+)",
          order: 30,
        },
        suffix: {
          type: "text",
          label: "Suffix",
          order: 40,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 20,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 30,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "logo_cloud": {
    logos: {
      type: "text_list",
      label: "logos",
      order: 10,
    },
  },

  "method_1": {
    steps: {
      type: "repeater",
      label: "Schritte",
      order: 10,
      itemSchema: {
        description: {
          type: "longtext",
          label: "Beschreibung",
          order: 40,
        },
        id: {
          type: "text",
          label: "ID (eindeutig)",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        metric: {
          type: "text",
          label: "Metrik (z.B. Phase 1)",
          order: 30,
        },
      },
    },
    _g5_cta: {
      type: "group",
      label: "Call-to-Action",
      order: 20,
      flat: true,
      schema: {
        ctaHref: {
          type: "text",
          label: "CTA Link",
          order: 10,
        },
        ctaLabel: {
          type: "text",
          label: "CTA Label",
          order: 20,
        },
      },
    },
    _g4_image: {
      type: "group",
      label: "Bild",
      order: 30,
      flat: true,
      schema: {
        imageAlt: {
          type: "text",
          label: "Bild Alt-Text",
          order: 10,
        },
        imageSrc: {
          type: "image",
          label: "Bild",
          order: 20,
        },
        imageObjectFit: {
          type: "select",
          label: "Bild Anpassung",
          order: 30,
          options: [
            {
              label: "Cover (Standard)",
              value: "cover",
            },
            {
              label: "Contain",
              value: "contain",
            },
            {
              label: "Fill",
              value: "fill",
            },
          ],
        },
        imageObjectPosition: {
          type: "text",
          label: "Bild Position (z.B. center center)",
          order: 40,
        },
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 40,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 50,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "metric_cards": {
    metrics: {
      type: "text_list",
      label: "metrics",
      order: 10,
    },
  },

  "mini_blog_cards": {
    posts: {
      type: "text_list",
      label: "posts",
      order: 10,
    },
  },

  "newsletter_inline": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Newsletter",
    },
    ctaHref: {
      type: "text",
      label: "ctaHref",
      order: 20,
    },
    ctaLabel: {
      type: "text",
      label: "ctaLabel",
      order: 30,
      defaultValue: "Anmelden",
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 40,
      defaultValue: "Tipps direkt in dein Postfach.",
    },
  },

  "our_customers": {
    label: {
      type: "text",
      label: "Label",
      order: 10,
    },
    title: {
      type: "text",
      label: "Titel",
      order: 20,
    },
    customers: {
      type: "repeater",
      label: "Kunden",
      order: 30,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        alt: {
          type: "text",
          label: "Alt-Text",
          order: 20,
        },
        name: {
          type: "text",
          label: "Name",
          order: 30,
        },
        imgSrc: {
          type: "image",
          label: "Bild",
          order: 40,
        },
        category: {
          type: "text",
          label: "Kategorie",
          order: 50,
        },
        role: {
          type: "text",
          label: "Rolle / Funktion",
          order: 60,
        },
        badge: {
          type: "text",
          label: "Badge",
          order: 70,
        },
        imageSrc: {
          type: "image",
          label: "Bild",
          order: 80,
        }
      },
    },
  },

  "page_slim_hero_1": {
    title: {
      type: "text",
      label: "Überschrift",
      order: 10,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 20,
    },
    align: {
      type: "select",
      label: "Ausrichtung",
      order: 30,
      options: [
        {
          label: "Linksbündig",
          value: "left",
        },
        {
          label: "Zentriert",
          value: "center",
        },
      ],
    },
    height: {
      type: "select",
      label: "Höhe",
      order: 40,
      options: [
        {
          label: "Flach",
          value: "sm",
        },
        {
          label: "Mittel",
          value: "md",
        },
        {
          label: "Hoch",
          value: "lg",
        },
      ],
    },
    backgroundImageSrc: {
      type: "image",
      label: "Hintergrundbild",
      order: 50,
    },
    backgroundOverlay: {
      type: "text",
      label: "Abdunklung des Hintergrunds",
      order: 60,
      advanced: true,
      description: "Tailwind-Gradient, z. B. from-background/80 to-background/40.",
    },
  },

  "partners_strip_1": {
    items: {
      type: "repeater",
      label: "Partner",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        alt: {
          type: "text",
          label: "Alt-Text",
          order: 20,
        },
        href: {
          type: "text",
          label: "Link",
          order: 30,
        },
        name: {
          type: "text",
          label: "Name",
          order: 40,
        },
        imgSrc: {
          type: "image",
          label: "Logo",
          order: 50,
        },
        label: {
          type: "text",
          label: "Kategorie",
          order: 60,
        },
        iconSrc: {
          type: "image",
          label: "Icon",
          order: 70,
        },
        openInNewTab: {
          type: "boolean",
          label: "Link in neuem Tab öffnen",
          order: 80,
          advanced: true,
        }
      },
    },
    _g2_header: {
      type: "group",
      label: "Header",
      order: 20,
      flat: true,
      schema: {
        label: {
          type: "text",
          label: "Label",
          order: 10,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 20,
        },
        subtitle: {
          type: "longtext",
          label: "Untertitel",
          order: 30,
        },
      },
    },
    _g6_layout: {
      type: "group",
      label: "Layout",
      order: 30,
      flat: true,
      schema: {
        itemSize: {
          type: "number",
          label: "Item Größe (px)",
          order: 10,
        },
        speedPxPerSecond: {
          type: "number",
          label: "Scroll-Geschwindigkeit (px/s)",
          order: 20,
        },
      },
    },
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 40,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "pdf_download_list": {
    title: {
      type: "text",
      label: "Überschrift",
      order: 10,
    },
    documents: {
      type: "repeater",
      label: "Dokumente",
      order: 20,
      itemTitleKey: "name",
      itemSchema: {
        type: {
          type: "text",
          label: "Dateityp",
          order: 40,
          advanced: true,
        },
        description: {
          type: "text",
          label: "Kurzbeschreibung",
          order: 20,
        },
        name: {
          type: "text",
          label: "Titel des Dokuments",
          order: 10,
        },
        fileUrl: {
          type: "text",
          label: "Datei-Adresse",
          order: 30,
          description: "Pfad oder URL zur Datei. Leer heißt: kein Download-Link.",
        },
        id: {
          type: "text",
          label: "Interne ID",
          order: 50,
          advanced: true,
        },
      },
    },
  },

  "process_steps": {
    steps: {
      type: "text_list",
      label: "steps",
      order: 10,
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Dein Prozess",
    },
  },

  "process_timeline_cards_1": {
    items: {
      type: "repeater",
      label: "items",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "p1",
        },
        text: {
          type: "text",
          label: "text",
          order: 20,
          defaultValue: "Kickoff, Analyse und Zieldefinition.",
        },
        phase: {
          type: "text",
          label: "phase",
          order: 30,
          defaultValue: "Woche 1",
        },
      },
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Roadmap für nachhaltige Resultate.",
    },
  },

  "publications_1": {
    label: {
      type: "text",
      label: "Eyebrow Label",
      order: 10,
    },
    title: {
      type: "text",
      label: "Titel",
      order: 20,
    },
    columns: {
      type: "select",
      label: "Spalten",
      order: 30,
      options: [
        {
          label: "1 Spalte",
          value: "1",
        },
        {
          label: "2 Spalten",
          value: "2",
        },
        {
          label: "3 Spalten",
          value: "3",
        },
        {
          label: "4 Spalten",
          value: "4",
        },
      ],
    },
    enabled: {
      type: "boolean",
      label: "Sichtbar (gesamt)",
      order: 40,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 50,
    },
    bookItems: {
      type: "repeater",
      label: "Bücher",
      order: 60,
      itemSchema: {
        isbn: {
          type: "text",
          label: "ISBN",
          order: 10,
        },
        year: {
          type: "text",
          label: "Jahr",
          order: 20,
        },
        badge: {
          type: "text",
          label: "Badge (z.B. PREPRINT, BOOK)",
          order: 30,
        },
        ctaHref: {
          type: "text",
          label: "Button Link",
          order: 40,
        },
        details: {
          type: "text",
          label: "Details (z.B. 182 Seiten · Deutsch)",
          order: 50,
        },
        backBody: {
          type: "longtext",
          label: "Rückseite Text",
          order: 60,
        },
        ctaLabel: {
          type: "text",
          label: "Button Label",
          order: 70,
        },
        backTitle: {
          type: "text",
          label: "Rückseite Titel",
          order: 80,
        },
        frontTitle: {
          type: "text",
          label: "Vorderseite Titel",
          order: 90,
        },
        backBgColor: {
          type: "color",
          label: "Rückseite Hintergrundfarbe",
          order: 100,
        },
        backImageAlt: {
          type: "text",
          label: "Rückseite Bild Alt",
          order: 110,
        },
        backImageSrc: {
          type: "image",
          label: "Rückseite Bild",
          order: 120,
        },
        backSubtitle: {
          type: "text",
          label: "Rückseite Untertitel",
          order: 130,
        },
        frontBgColor: {
          type: "color",
          label: "Vorderseite Hintergrundfarbe",
          order: 140,
        },
        backTextColor: {
          type: "color",
          label: "Rückseite Textfarbe",
          order: 150,
        },
        frontImageAlt: {
          type: "text",
          label: "Vorderseite Bild Alt",
          order: 160,
        },
        frontImageFit: {
          type: "select",
          label: "Bild Fit",
          order: 170,
          options: [
            {
              label: "Cover",
              value: "cover",
            },
            {
              label: "Contain",
              value: "contain",
            },
            {
              label: "Fill",
              value: "fill",
            },
          ],
        },
        frontImageSrc: {
          type: "image",
          label: "Vorderseite Bild",
          order: 180,
        },
        frontSubtitle: {
          type: "text",
          label: "Vorderseite Untertitel",
          order: 190,
        },
        frontTextColor: {
          type: "color",
          label: "Vorderseite Textfarbe",
          order: 200,
        },
        frontImagePosition: {
          type: "text",
          label: "Bild Position (z.B. center top)",
          order: 210,
        },
      },
    },
    enabledMobile: {
      type: "boolean",
      label: "Sichtbar auf Mobil",
      order: 70,
    },
    enabledDesktop: {
      type: "boolean",
      label: "Sichtbar auf Desktop",
      order: 80,
    },
    publicationItems: {
      type: "repeater",
      label: "Publikationen",
      order: 90,
      itemSchema: {
        doi: {
          type: "text",
          label: "DOI",
          order: 10,
        },
        tags: {
          type: "text_list",
          label: "Tags",
          order: 20,
        },
        year: {
          type: "text",
          label: "Jahr",
          order: 30,
        },
        badge: {
          type: "text",
          label: "Badge (z.B. PREPRINT, BOOK)",
          order: 40,
        },
        ctaHref: {
          type: "text",
          label: "Button Link",
          order: 50,
        },
        backBody: {
          type: "longtext",
          label: "Rückseite Text",
          order: 60,
        },
        ctaLabel: {
          type: "text",
          label: "Button Label",
          order: 70,
        },
        platform: {
          type: "text",
          label: "Plattform (z.B. ZENODO)",
          order: 80,
        },
        backTitle: {
          type: "text",
          label: "Rückseite Titel",
          order: 90,
        },
        frontTitle: {
          type: "text",
          label: "Vorderseite Titel",
          order: 100,
        },
        sampleSize: {
          type: "text",
          label: "Stichprobengröße (z.B. n = 378)",
          order: 110,
        },
        backBgColor: {
          type: "color",
          label: "Rückseite Hintergrundfarbe",
          order: 120,
        },
        backImageAlt: {
          type: "text",
          label: "Rückseite Bild Alt",
          order: 130,
        },
        backImageSrc: {
          type: "image",
          label: "Rückseite Bild",
          order: 140,
        },
        backSubtitle: {
          type: "text",
          label: "Rückseite Untertitel",
          order: 150,
        },
        frontBgColor: {
          type: "color",
          label: "Vorderseite Hintergrundfarbe",
          order: 160,
        },
        backTextColor: {
          type: "color",
          label: "Rückseite Textfarbe",
          order: 170,
        },
        frontImageAlt: {
          type: "text",
          label: "Vorderseite Bild Alt",
          order: 180,
        },
        frontImageFit: {
          type: "select",
          label: "Bild Fit",
          order: 190,
          options: [
            {
              label: "Cover",
              value: "cover",
            },
            {
              label: "Contain",
              value: "contain",
            },
            {
              label: "Fill",
              value: "fill",
            },
          ],
        },
        frontImageSrc: {
          type: "image",
          label: "Vorderseite Bild",
          order: 200,
        },
        frontSubtitle: {
          type: "text",
          label: "Vorderseite Untertitel",
          order: 210,
        },
        frontTextColor: {
          type: "color",
          label: "Vorderseite Textfarbe",
          order: 220,
        },
        frontImagePosition: {
          type: "text",
          label: "Bild Position (z.B. center top)",
          order: 230,
        },
      },
    },
  },

  "quote_spotlight_1": {
    role: {
      type: "text",
      label: "role",
      order: 10,
      defaultValue: "Client",
    },
    quote: {
      type: "text",
      label: "quote",
      order: 20,
      defaultValue: "Das war das erste System, das ich ohne Reibung in meinen Alltag bringen konnte.",
    },
    person: {
      type: "text",
      label: "person",
      order: 30,
      defaultValue: "Nina K.",
    },
  },

  "scroll_progress_widget": {
    _g1_visibility: {
      type: "group",
      label: "Sichtbarkeit",
      order: 10,
      flat: true,
      schema: {
        enabled: {
          type: "boolean",
          label: "Sichtbar (gesamt)",
          order: 10,
        },
        enabledMobile: {
          type: "boolean",
          label: "Sichtbar auf Mobil",
          order: 20,
        },
        enabledDesktop: {
          type: "boolean",
          label: "Sichtbar auf Desktop",
          order: 30,
        },
      },
    },
  },

  "section_heading": {
    label: {
      type: "text",
      label: "Eyebrow Label",
      order: 20,
    },
    align: {
      type: "select",
      label: "Ausrichtung",
      order: 10,
      options: [
        {
          label: "Links",
          value: "left",
        },
        {
          label: "Mitte",
          value: "center",
        },
        {
          label: "Rechts",
          value: "right",
        },
      ],
    },
    title: {
      type: "text",
      label: "Titel",
      order: 30,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel / Subline",
      order: 40,
    },
    titleSize: {
      type: "select",
      label: "Titel Größe",
      order: 50,
      options: [
        {
          label: "Klein",
          value: "sm",
        },
        {
          label: "Mittel",
          value: "md",
        },
        {
          label: "Groß",
          value: "lg",
        },
        {
          label: "Extra Groß",
          value: "xl",
        },
      ],
    },
  },

  "services_grid_1": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Services, die Ergebnisse liefern.",
    },
    services: {
      type: "repeater",
      label: "services",
      order: 20,
      itemSchema: {
        description: {
          type: "text",
          label: "description",
          order: 30,
          defaultValue: "Individuelle Steuerung für Training, Food und Recovery.",
        },
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "s1",
        },
        name: {
          type: "text",
          label: "name",
          order: 20,
          defaultValue: "Strategie",
        },
      },
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 30,
      defaultValue: "Klare Module, kombinierbar nach Ziel und Startpunkt.",
    },
  },

  "simple_map_card": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Standort",
    },
    mapUrl: {
      type: "text",
      label: "mapUrl",
      order: 20,
    },
    address: {
      type: "text",
      label: "address",
      order: 30,
      defaultValue: "Musterstraße 1, 12345 Musterstadt",
    },
    buttonLabel: {
      type: "text",
      label: "buttonLabel",
      order: 40,
      defaultValue: "Route planen",
    },
  },

  "social_links": {
    links: {
      type: "text_list",
      label: "links",
      order: 10,
    },
  },

  "split_content": {
    text: {
      type: "text",
      label: "text",
      order: 10,
      defaultValue: "Nutze dieses Layout für eine klare Botschaft mit visuellem Fokus.",
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Text und Bild kombiniert",
    },
    imageAlt: {
      type: "image",
      label: "imageAlt",
      order: 30,
      defaultValue: "Split content image",
    },
    imageSrc: {
      type: "image",
      label: "imageSrc",
      order: 40,
      defaultValue: "",
    },
  },

  "stats_bar": {
    items: {
      type: "text_list",
      label: "items",
      order: 10,
    },
  },

  "steps_zigzag_1": {
    steps: {
      type: "repeater",
      label: "steps",
      order: 10,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "z1",
        },
        text: {
          type: "text",
          label: "text",
          order: 20,
          defaultValue: "Status, Ziele und Hebel sauber aufsetzen.",
        },
        title: {
          type: "text",
          label: "title",
          order: 30,
          defaultValue: "Analyse",
        },
      },
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Vom Start bis zum Ergebnis.",
    },
  },

  "subline": {
    content: {
      type: "text",
      label: "content",
      order: 10,
      defaultValue: "Neue Subline",
    },
  },

  "team_showcase_1": {
    title: {
      type: "text",
      label: "title",
      order: 10,
      defaultValue: "Ein Team, ein System, klare Standards.",
    },
    members: {
      type: "repeater",
      label: "members",
      order: 20,
      itemSchema: {
        id: {
          type: "text",
          label: "id",
          order: 10,
          defaultValue: "m1",
        },
        name: {
          type: "text",
          label: "name",
          order: 20,
          defaultValue: "Team Member 1",
        },
        role: {
          type: "text",
          label: "role",
          order: 30,
          defaultValue: "Projektleitung",
        },
        imageSrc: {
          type: "image",
          label: "imageSrc",
          order: 40,
          defaultValue: "",
        },
      },
    },
    subtitle: {
      type: "text",
      label: "subtitle",
      order: 30,
      defaultValue: "Nahbar, kompetent und schnell in der Umsetzung.",
    },
  },

  "testimonial_grid": {
    quotes: {
      type: "text_list",
      label: "quotes",
      order: 10,
    },
  },

  "testimonial_quote": {
    role: {
      type: "text",
      label: "role",
      order: 10,
      defaultValue: "Paket Basis",
    },
    quote: {
      type: "text",
      label: "quote",
      order: 20,
      defaultValue: "Die Zusammenarbeit war der Wendepunkt für unser Team.",
    },
    author: {
      type: "text",
      label: "author",
      order: 30,
      defaultValue: "Client Name",
    },
  },

  "text": {
    content: {
      type: "text",
      label: "content",
      order: 10,
      defaultValue: "Neuer Textabschnitt.",
    },
  },

  "text_with_image_cards_1": {
    label: {
      type: "text",
      label: "Über-Zeile",
      order: 10,
    },
    title: {
      type: "text",
      label: "Überschrift",
      order: 20,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 30,
    },
    items: {
      type: "repeater",
      label: "Karten",
      order: 40,
      itemTitleKey: "title",
      itemSchema: {
        description: {
          type: "longtext",
          label: "Beschreibung",
          order: 20,
        },
        title: {
          type: "text",
          label: "Titel der Karte",
          order: 10,
        },
        imageSrc: {
          type: "image",
          label: "Bild",
          order: 30,
        },
        imageAlt: {
          type: "text",
          label: "Alt-Text des Bildes",
          order: 40,
          advanced: true,
        },
        id: {
          type: "text",
          label: "Interne ID",
          order: 50,
          advanced: true,
        },
      },
    },
  },

  "timeline_simple": {
    steps: {
      type: "text_list",
      label: "steps",
      order: 10,
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "So läuft es ab",
    },
  },

  "video_embed": {
    src: {
      type: "image",
      label: "src",
      order: 10,
      defaultValue: "",
    },
    title: {
      type: "text",
      label: "title",
      order: 20,
      defaultValue: "Video",
    },
  },

  "video_playlist_1": {
    label: {
      type: "text",
      label: "Label",
      order: 10,
    },
    title: {
      type: "text",
      label: "Titel",
      order: 20,
    },
    videos: {
      type: "repeater",
      label: "Videos",
      order: 30,
      itemSchema: {
        id: {
          type: "text",
          label: "ID",
          order: 10,
        },
        src: {
          type: "video",
          label: "Video URL",
          order: 20,
        },
        title: {
          type: "text",
          label: "Titel",
          order: 30,
        },
        duration: {
          type: "text",
          label: "Dauer",
          order: 40,
        },
        thumbnailSrc: {
          type: "image",
          label: "Thumbnail",
          order: 50,
        },
      },
    },
    autoPlay: {
      type: "boolean",
      label: "Auto-Play",
      order: 40,
    },
    subtitle: {
      type: "longtext",
      label: "Untertitel",
      order: 50,
    },
  },

};
