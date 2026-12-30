#!/bin/bash
# Smith Visuals — index.html-Zusammenbau
# Setzt index.html aus den sections/*.html-Fragmenten + Kopf/Fuß zusammen.
#
# Abschnitt AN/AUS schalten: Zeile in SECTIONS auskommentieren/einkommentieren
# und dieses Skript neu ausführen. Zugehörige styles/*.css-Zeile im Kopf
# ebenfalls auskommentieren, sonst wird ungenutztes CSS nachgeladen.

cd "$(dirname "$0")"
V=$(date +%s)

cat > _head.html <<HEADEOF
<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="Videoproduktion aus Köln und Bonn: Short-Form-Videos, Event-Content und Podcasts für Unternehmen. Ein Drehtag, Content für Monate. Deutschlandweit im Einsatz." />
  <link rel="canonical" href="https://smithvisuals.de/" />
  <meta name="theme-color" content="#0a0a0c" />
  <title>Smith Visuals | Videoproduktion Köln &amp; Bonn für Unternehmen</title>
  <link rel="icon" type="image/svg+xml" href="assets/Favicon.svg" />
  <link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png" />
  <link rel="apple-touch-icon" href="assets/favicon-512.png" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Smith Visuals" />
  <meta property="og:title" content="Smith Visuals | Ein Drehtag. Content für Monate." />
  <meta property="og:description" content="Videoproduktion aus Köln und Bonn: Short-Form-Videos, Event-Content und Podcasts für Unternehmen. Ein Drehtag, Content für Monate. Deutschlandweit im Einsatz." />
  <meta property="og:url" content="https://smithvisuals.de/" />
  <meta property="og:image" content="https://smithvisuals.de/assets/portfolio/og-image.jpg" />
  <meta property="og:locale" content="de_DE" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Smith Visuals | Ein Drehtag. Content für Monate." />
  <meta name="twitter:description" content="Videoproduktion aus Köln und Bonn: Short-Form-Videos, Event-Content und Podcasts für Unternehmen. Ein Drehtag, Content für Monate. Deutschlandweit im Einsatz." />
  <meta name="twitter:image" content="https://smithvisuals.de/assets/portfolio/og-image.jpg" />

  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "name": "Smith Visuals",
        "description": "Videoproduktion aus Köln und Bonn: Short-Form-Videos, Event-Content und Podcasts für Unternehmen. Ein Drehtag, Content für Monate. Deutschlandweit im Einsatz.",
        "founder": {
          "@type": "Person",
          "name": "Tobiasz Smith",
          "alternateName": "Toby Smith"
        },
        "email": "info@smithvisuals.de",
        "telephone": "+4917670067578",
        "url": "https://smithvisuals.de/",
        "areaServed": ["Köln", "Bonn", "Nordrhein-Westfalen", "Deutschland"],
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "An der Alten Beienburg 16",
          "postalCode": "51503",
          "addressLocality": "Rösrath",
          "addressCountry": "DE"
        },
        "sameAs": [
          "https://www.instagram.com/tobysmithvisuals/",
          "https://www.linkedin.com/in/tobiasz-smith-8109a9253/"
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Wie läuft eine Zusammenarbeit ab?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "In sechs Schritten: Erstgespräch, Konzept, Skript und Drehplan, Dreh mit Live-Regiemonitor, Schnitt und Sounddesign, Feedback und Übergabe, auf Wunsch inklusive Posting. Sie haben die ganze Zeit einen festen Ansprechpartner."
            }
          },
          {
            "@type": "Question",
            "name": "Wie schnell erhalte ich meine Videos?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "In der Regel innerhalb von 1 bis 2 Wochen nach dem Dreh. Express-Lieferung innerhalb von 48 Stunden ist auf Anfrage möglich."
            }
          },
          {
            "@type": "Question",
            "name": "Wie schnell bekomme ich mein Aftermovie?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "In der Regel innerhalb von 1 bis 2 Wochen. Ein kurzer Teaser für Social Media ist auf Wunsch schon am nächsten Tag fertig."
            }
          },
          {
            "@type": "Question",
            "name": "Was kostet ein Imagefilm?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Jedes Projekt wird individuell auf Ihre Ziele abgestimmt. Nach dem kostenfreien Erstgespräch erhalten Sie innerhalb von 24 Stunden ein transparentes Angebot."
            }
          },
          {
            "@type": "Question",
            "name": "Wer schreibt das Skript?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Konzept, Skript und Regie sind in jedem Projekt enthalten. Sie bringen Ihr Wissen ein, ich mache daraus eine Geschichte, die wirkt."
            }
          },
          {
            "@type": "Question",
            "name": "Was, wenn mein Team vor der Kamera unsicher ist?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Das ist völlig normal. Ich führe Ihr Team mit klaren Anweisungen entspannt durch den Dreh. Die meisten fühlen sich nach wenigen Minuten wohl, und genau diese Natürlichkeit sieht man später im Video."
            }
          },
          {
            "@type": "Question",
            "name": "Wie viele Videos entstehen an einem Drehtag?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Mit Batch-Produktion sehr viele: Für Carlution sind 28 Videos in 4 Stunden sowie 40 Videos in 8 Stunden entstanden, für ein Berufskolleg acht Imagefilme an einem Drehtag."
            }
          },
          {
            "@type": "Question",
            "name": "Kann ich beim Dreh live zusehen?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Ja. Sie erhalten einen eigenen Regiemonitor und sehen live, was gedreht wird, aus bis zu 400 Metern Entfernung. So entscheiden Sie direkt am Set mit."
            }
          },
          {
            "@type": "Question",
            "name": "Übernehmen Sie auch das Posting?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Ja. Auf Wunsch übernehme ich Captions, Hashtags, Posting und Stories für Instagram, TikTok und LinkedIn."
            }
          },
          {
            "@type": "Question",
            "name": "Übernehmen Sie auch die Werbeanzeigen?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Ja, auf Wunsch schalte und betreue ich Meta Ads auf Instagram und Facebook. Das Werbebudget zahlen Sie direkt an Meta, meine Betreuung wird separat abgerechnet."
            }
          },
          {
            "@type": "Question",
            "name": "Filmen Sie auch Events?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Ja, Events sind einer meiner Schwerpunkte. Aftermovies, Interviews vor Ort sowie Vorträge und Panel-Talks in voller Länge, zum Beispiel für ESN & More Nutrition, Carlution x RTL und den eBus Summit. Mehr dazu unter „Events“."
            }
          },
          {
            "@type": "Question",
            "name": "Filmen Sie auch Veranstaltungen an Schulen und Akademien?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Ja. Tag der offenen Tür, Abschlussfeiern und Infotage gehören fest zu meiner Arbeit."
            }
          },
          {
            "@type": "Question",
            "name": "In welcher Region sind Sie unterwegs?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Mein Sitz ist zwischen Köln und Bonn, gedreht wird deutschlandweit. Ob Drehtag, Event oder Podcast: Ich komme zu Ihnen."
            }
          },
          {
            "@type": "Question",
            "name": "Wie viele Korrekturschleifen sind enthalten?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Je nach Paket eine bis drei. Weitere Anpassungen sind jederzeit möglich."
            }
          },
          {
            "@type": "Question",
            "name": "Wofür darf ich die Videos nutzen?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Sie erhalten die Nutzungsrechte für Website und Social Media. Für bezahlte Werbung und TV gibt es eine erweiterte Lizenz."
            }
          }
        ]
      }
    ]
  }
  </script>

  <link rel="preload" href="assets/fonts/geist-regular.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="assets/fonts/league-gothic-variable.ttf" as="font" type="font/ttf" crossorigin />

  <link rel="stylesheet" href="styles/fonts.css?v=$V" />
  <link rel="stylesheet" href="styles/tokens.css?v=$V" />
  <link rel="stylesheet" href="styles/base.css?v=$V" />
  <link rel="stylesheet" href="styles/nav.css?v=$V" />
  <link rel="stylesheet" href="styles/hero.css?v=$V" />
  <link rel="stylesheet" href="styles/hero-cinema.css?v=$V" />
  <link rel="stylesheet" href="styles/project-nudge.css?v=$V" />
  <link rel="stylesheet" href="styles/clients.css?v=$V" />
  <link rel="stylesheet" href="styles/grain.css?v=$V" />
  <link rel="stylesheet" href="styles/preloader.css?v=$V" />

  <link rel="preload" href="styles/services.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/paket-modal.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/pakete.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/ablauf.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/monitor-band.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/faq.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <!-- <link rel="stylesheet" href="styles/divider.css?v=$V" /> -->
  <link rel="stylesheet" href="styles/zahlen.css?v=$V" />
  <link rel="stylesheet" href="styles/intro-stimmen.css?v=$V" />
  <link rel="stylesheet" href="styles/stimmen-wheel.css?v=$V" />
  <link rel="preload" href="styles/bts-strip.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/testimonials.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/portfolio.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/reels-wall.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/fotos.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/behind-scenes.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/kontakt.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/footer.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/interactions.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/photo-credits.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/simplify.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/polish.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/mobile-compact.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/mobile-flow.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <link rel="preload" href="styles/type-hierarchy.css?v=$V" as="style" onload="this.onload=null;this.rel='stylesheet'" />
  <noscript>
    <link rel="stylesheet" href="styles/services.css?v=$V" />
    <link rel="stylesheet" href="styles/paket-modal.css?v=$V" />
    <link rel="stylesheet" href="styles/pakete.css?v=$V" />
    <link rel="stylesheet" href="styles/ablauf.css?v=$V" />
    <link rel="stylesheet" href="styles/monitor-band.css?v=$V" />
    <link rel="stylesheet" href="styles/faq.css?v=$V" />
    <link rel="stylesheet" href="styles/interactions.css?v=$V" />
    <link rel="stylesheet" href="styles/testimonials.css?v=$V" />
    <link rel="stylesheet" href="styles/portfolio.css?v=$V" />
    <link rel="stylesheet" href="styles/reels-wall.css?v=$V" />
    <link rel="stylesheet" href="styles/fotos.css?v=$V" />
    <link rel="stylesheet" href="styles/behind-scenes.css?v=$V" />
    <link rel="stylesheet" href="styles/kontakt.css?v=$V" />
    <link rel="stylesheet" href="styles/footer.css?v=$V" />
    <link rel="stylesheet" href="styles/simplify.css?v=$V" />
    <link rel="stylesheet" href="styles/polish.css?v=$V" />
    <link rel="stylesheet" href="styles/bts-strip.css?v=$V" />
    <link rel="stylesheet" href="styles/mobile-compact.css?v=$V" />
    <link rel="stylesheet" href="styles/mobile-flow.css?v=$V" />
    <link rel="stylesheet" href="styles/type-hierarchy.css?v=$V" />
  </noscript>
  <script src="js/preloader.js?v=$V" defer></script>
</head>
<body>
HEADEOF
cat sections/preloader.html >> _head.html
cat >> _head.html <<'EOF'
  <script>
    (function () {
      if (sessionStorage.getItem("smithVisualsPreloaderShown") === "1") {
        var el = document.getElementById("preloader");
        if (el) el.remove();
      } else {
        sessionStorage.setItem("smithVisualsPreloaderShown", "1");
      }
    })();
  </script>

  <a class="skip-link" href="#main-content">Zum Inhalt springen</a>

EOF

cat > _main_open.html <<'EOF'

  <main id="main-content">
EOF

cat > _main_close_tail.html <<'EOF'
  </main>

EOF

cat > _tail.html <<TAILEOF

  <script src="js/video-interaction.js?v=$V" defer></script>
  <script src="js/nav.js?v=$V" defer></script>
  <script src="js/hero.js?v=$V" defer></script>
  <script src="js/hero-reel.js?v=$V" defer></script>
  <script src="js/hero-viewer.js?v=$V" defer></script>
  <script src="js/paket-toggle.js?v=$V" defer></script>
  <script src="js/haptics.js?v=$V" defer></script>
  <script src="js/zahlen.js?v=$V" defer></script>
  <script src="js/intro-reel.js?v=$V" defer></script>
  <script src="js/stimmen-wheel.js?v=$V" defer></script>
  <script src="js/mobile-carousel.js?v=$V" defer></script>
  <script src="js/reels-wall.js?v=$V" defer></script>
  <script src="js/fotos.js?v=$V" defer></script>
  <script src="js/hero-choices.js?v=$V" defer></script>
  <script src="js/kontakt.js?v=$V" defer></script>
  <script src="js/paket-modal.js?v=$V" defer></script>
  <script src="js/clients-marquee.js?v=$V" defer></script>
  <script src="js/photo-credits.js?v=$V" defer></script>
  <script src="js/interactions.js?v=$V" defer></script>
  <script src="js/testimonials-showcase.js?v=$V" defer></script>
  <script src="js/reveal.js?v=$V" defer></script>
</body>
</html>
TAILEOF
sed -i "s/\$V/$V/g" _tail.html

# --- Abschnitte in Reihenfolge (Nachtrag 11.11.2026: inkl. 4a, 6a, 8a) -----------
SECTIONS=(
  sections/hero.html
  sections/nav.html
  __MAIN_OPEN__
  sections/clients.html
  # sections/intro-reel.html  (Dez 29: in Hero / Über mich / Ablauf aufgegangen)
  sections/zahlen.html
  sections/portfolio.html
  sections/reels-wall.html
  sections/fotos.html
  sections/stimmen.html
  # sections/bts-strip.html  (Dez 29: in Hero / Über mich / Ablauf aufgegangen)
  sections/services.html
  sections/behind-scenes.html
  # sections/monitor-band.html  (Dez 29: in Hero / Über mich / Ablauf aufgegangen)
  sections/ablauf.html
  sections/pakete.html
  sections/faq.html
  sections/kontakt.html
  __MAIN_CLOSE__
  sections/paket-modal.html
  sections/footer.html
)
# Dez 2026 (Redesign): entfernt, weil doppelt zu Hero/Portfolio/Paketen:
# hero-intro, zielgruppen, short-form, chance, usp, komplett-betreuung, portfolio-video

FILES=(_head.html)
for s in "${SECTIONS[@]}"; do
  case "$s" in
    __MAIN_OPEN__) FILES+=(_main_open.html) ;;
    __MAIN_CLOSE__) FILES+=(_main_close_tail.html) ;;
    *) FILES+=("$s") ;;
  esac
done
FILES+=(_tail.html)

cat "${FILES[@]}" > index.html
rm -f _head.html _main_open.html _main_close_tail.html _tail.html

echo "index.html gebaut ($(wc -l < index.html) Zeilen)."
