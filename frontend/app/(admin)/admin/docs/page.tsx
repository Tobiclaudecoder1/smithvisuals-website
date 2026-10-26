"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type DocSection = {
  id: string;
  title: string;
  icon: string;
  content: DocBlock[];
};

type DocBlock =
  | { type: "heading"; text: string }
  | { type: "text"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: string[] }
  | { type: "tip"; text: string }
  | { type: "warning"; text: string }
  | { type: "code"; text: string }
  | { type: "divider" };

// ---------------------------------------------------------------------------
// Documentation Data
// ---------------------------------------------------------------------------

const DOCS: DocSection[] = [
  {
    id: "overview",
    title: "Übersicht",
    icon: "01",
    content: [
      { type: "heading", text: "Willkommen im Admin Panel" },
      {
        type: "text",
        text: "Das Admin Panel ist die zentrale Verwaltungsoberfläche für die gesamte Website. Hier kannst du Seiten erstellen, Inhalte bearbeiten, Kontaktanfragen verwalten, Benutzer administrieren und vieles mehr.",
      },
      { type: "heading", text: "Bereiche im Überblick" },
      {
        type: "list",
        items: [
          "Seiten — der Einstieg für Inhalte: pro Seite ein Formular mit sprechenden Feldnamen",
          "Page Builder — Seiten aus Sektionen und Komponenten zusammensetzen",
          "Prop Manager — dasselbe roher: alle Props jeder Seite und Komponente (unter „Erweitert“)",
          "Mediathek — Bilder und Dateien hochladen und verwalten",
          "Blog — Beiträge erstellen und veröffentlichen",
          "Testimonials — Kundenstimmen für die öffentliche Seite /testimonials",
          "Quiz — Fragebögen anlegen, Auswertungen einsehen",
          "Termine — Buchungssystem mit Services, Slots, Kalender und Zugangscodes",
          "Events — Veranstaltungen und Anmeldungen",
          "Kontakt — Anfragen verwalten, beantworten und Formular-Vorlagen konfigurieren",
          "Newsletter — Abonnenten und Kampagnen",
          "QR-Codes — QR-Codes einzeln oder als Batch, mit Aufruf-Statistik",
          "Benutzer — Benutzer, Rollen und Berechtigungen verwalten",
          "Navigation — Menüpunkte, Navbar (inkl. Info-Leiste), Footer und Seitenkategorien",
          "SEO-Manager — Meta-Tags, Focus-Keywords, Schema.org, Sitemap, robots.txt",
          "Analyse — Seitenaufrufe, Geräte, Browser, UTM-Quellen",
          "Sicherheit — Anmelde-Einstellungen, Registrierungs-Notaus",
          "Bug Tracker — gemeldete Fehler sammeln und abarbeiten",
          "Rechtliches — Impressum, Datenschutz, AGB und Nutzungsbedingungen verwalten",
          "Einstellungen — Module, E-Mail, Integrationen, Cookie-Banner, Code & CSS, Daten-Export",
        ],
      },
    ],
  },
  {
    id: "page-builder",
    title: "Page Builder",
    icon: "02",
    content: [
      { type: "heading", text: "Page Builder" },
      {
        type: "text",
        text: "Der Page Builder ermöglicht es, Seiten visuell aus vorgefertigten Komponenten zusammenzusetzen. Jede Seite besteht aus Sections, die Komponenten enthalten.",
      },
      { type: "heading", text: "Neue Seite erstellen" },
      {
        type: "steps",
        items: [
          "Navigiere zu Page Builder > Page",
          "Klicke auf \"Neue Seite\" und vergib einen Slug (z.B. \"landing-2025\")",
          "Die Seite wird als Builder-Page angelegt und erscheint in der Seitenliste",
          "Wähle die Seite aus und wechsle in den Edit-Modus",
        ],
      },
      { type: "heading", text: "Sections & Komponenten" },
      {
        type: "text",
        text: "Jede Seite hat mindestens eine Section. Sections sind Container mit eigenen Styling-Optionen (Hintergrundfarbe, Padding, CSS, Min-Height).",
      },
      {
        type: "steps",
        items: [
          "Klicke auf \"+ Add component\" innerhalb einer Section",
          "Wähle eine Komponente aus dem Dropdown (z.B. CTA Strip, Hero, Person Intro)",
          "Konfiguriere die Komponenten-Props im rechten Panel",
          "Speichere die Seite mit dem Save-Button",
        ],
      },
      {
        type: "tip",
        text: "Section-Einstellungen wie Hintergrundfarbe, Padding und CSS findest du im rechten Panel, wenn du die Section (nicht eine Komponente) auswählst.",
      },
      { type: "heading", text: "Seitentypen" },
      {
        type: "list",
        items: [
          "Builder — Flexibel aus Sections + Komponenten zusammengesetzt",
          "Landing — Spezialseiten (Home, Preise, About Me) mit fester Struktur, Props über Props Manager editierbar",
          "Service — Dienstleistungsseiten unter /services/[slug]",
        ],
      },
    ],
  },
  {
    id: "props-manager",
    title: "Prop Manager",
    icon: "03",
    content: [
      { type: "heading", text: "Props Manager" },
      {
        type: "text",
        text: "Der Props Manager ist das zentrale Tool zum Bearbeiten von Inhalten. Hier werden die Default-Props aller Komponenten und Seiten verwaltet — also Texte, Bilder, Listen und Konfigurationen.",
      },
      { type: "heading", text: "Zwei Tabs" },
      {
        type: "list",
        items: [
          "Components — Default-Props jeder registrierten Komponente bearbeiten. Änderungen wirken sich auf ALLE Seiten aus, die diese Komponente verwenden (sofern keine Überschreibung vorliegt).",
          "Pages — Default-Props pro Seite. Hier werden seitenspezifische Inhalte verwaltet. Bei Builder-Pages erscheinen hier auch die Props der eingebundenen Komponenten.",
        ],
      },
      { type: "heading", text: "Feldtypen" },
      {
        type: "list",
        items: [
          "text — Einzeiliges Textfeld",
          "longtext — Mehrzeiliges Textfeld (Textarea)",
          "image — Bildauswahl mit Media-Library-Anbindung",
          "boolean — Checkbox (An/Aus)",
          "text_list — Liste von Texten (mit Reihenfolge-Pfeilen)",
          "image_list — Liste von Bildern",
          "json — Freies JSON-Feld für komplexe Strukturen",
          "group — Verschachtelte Prop-Gruppe (z.B. Komponenten-Props innerhalb einer Seite)",
          "repeater — Wiederholbare Einträge mit Sub-Schema",
          "select — Auswahl aus vordefinierten Optionen",
          "color — Farbwähler",
          "number — Zahleneingabe",
        ],
      },
      { type: "heading", text: "Workflow" },
      {
        type: "steps",
        items: [
          "Wähle im linken Panel die Komponente oder Seite aus",
          "Bearbeite die Props im Visual-Editor (oder wechsle zu Raw JSON)",
          "Klicke auf Save — Änderungen werden sofort in der Datenbank gespeichert",
          "Die Website aktualisiert sich automatisch (Cache-Revalidierung)",
        ],
      },
      {
        type: "tip",
        text: "Bei Array-Feldern (text_list, image_list) kannst du mit den ↑/↓ Pfeilen die Reihenfolge ändern. Neue Einträge fügst du mit dem + Button hinzu.",
      },
      {
        type: "warning",
        text: "Vorsicht beim Bearbeiten von JSON-Feldern: Ungültiges JSON wird nicht gespeichert. Nutze den Visual-Editor wenn möglich.",
      },
    ],
  },
  {
    id: "contact",
    title: "Kontakt",
    icon: "04",
    content: [
      { type: "heading", text: "Contact & Ticket-System" },
      {
        type: "text",
        text: "Das Contact-System verwaltet Kontaktanfragen, die über die öffentlichen Formulare auf der Website eingehen. Jede Anfrage wird als Ticket mit einer eindeutigen ID erfasst.",
      },
      { type: "heading", text: "Ticket-Verwaltung" },
      {
        type: "steps",
        items: [
          "Öffne Contact > Open Tickets für die Ticketübersicht",
          "Klicke auf \"Öffnen\" um ein Ticket im Detail zu sehen",
          "Im Detail-View kannst du den Status ändern (open, in_progress, answered, closed)",
          "Schreibe eine Antwort — der Kunde wird automatisch per E-Mail benachrichtigt",
          "Interne Notizen (Checkbox \"Intern\") sind nur für Admins sichtbar",
          "Tickets können über den \"Löschen\" Button permanent entfernt werden",
        ],
      },
      { type: "heading", text: "Formulare konfigurieren" },
      {
        type: "text",
        text: "Unter Contact > Form Templates können Formulare erstellt und bearbeitet werden. Jedes Formular hat einen eindeutigen Key (z.B. \"general\", \"projektanfrage\") und definiert die Felder, die der Benutzer ausfüllt.",
      },
      {
        type: "list",
        items: [
          "Felder: Name, Typ (text, email, textarea, select, etc.), Pflichtfeld, Platzhalter",
          "Submit-Label und Erfolgsnachricht anpassbar",
          "E-Mail-Einstellungen pro Formular: Bestätigungsmail an Kunde, Benachrichtigung an Admin, Reply-Kopie",
          "Formulare über /contact?key=[form_key] erreichbar",
        ],
      },
      {
        type: "tip",
        text: "E-Mail-Einstellungen können global (Settings > Einstellungen) oder pro Formular überschrieben werden. Formular-Einstellungen haben Vorrang.",
      },
    ],
  },
  {
    id: "components",
    title: "Komponenten",
    icon: "05",
    content: [
      { type: "heading", text: "Komponenten-System" },
      {
        type: "text",
        text: "Alle UI-Bausteine der Website sind als Komponenten in der Component Registry registriert. Jede Komponente hat einen eindeutigen Key, typisierte Props mit Defaults und ein Schema für den Props Manager.",
      },
      { type: "heading", text: "Verfügbare Komponenten-Kategorien" },
      {
        type: "list",
        items: [
          "Hero-Komponenten — Große Einstiegsbereiche mit Bild, Text, CTA",
          "Person Intro — Vorstellung mit Bild, Badges, Features, Social Proof",
          "CTA Strips & Banner — Call-to-Action Bereiche",
          "Pricing — Preistabellen und Paketübersichten",
          "Service Areas — Leistungsbereiche-Grid",
          "Social — Social-Media-Integration",
          "About / Bio — Über-Mich Bereiche mit Credentials",
          "KPI / Stats — Kennzahlen und Statistiken",
          "FAQ — Häufig gestellte Fragen (Accordion)",
          "Testimonials — Kundenstimmen",
          "Blog / News — Beitragslisten und Vorschauen",
        ],
      },
      { type: "heading", text: "Komponente im Page Builder verwenden" },
      {
        type: "steps",
        items: [
          "Im Page Builder eine Section auswählen oder erstellen",
          "\"+ Add component\" klicken",
          "Komponente aus dem Dropdown auswählen",
          "Instance-Props im rechten Panel konfigurieren (überschreiben die Defaults)",
          "Speichern — die Komponente rendert mit den gesetzten Props",
        ],
      },
      {
        type: "tip",
        text: "Jede Komponente hat sinnvolle Defaults. Du musst nur die Props überschreiben, die du ändern möchtest. Alles andere wird automatisch aus den Default-Props geladen.",
      },
    ],
  },
  {
    id: "media",
    title: "Mediathek",
    icon: "06",
    content: [
      { type: "heading", text: "Mediathek" },
      {
        type: "text",
        text: "Die Mediathek verwaltet alle hochgeladenen Bilder und Dateien. Gespeichert wird in einem S3-kompatiblen Object Storage (lokal MinIO), ausgeliefert über öffentliche URLs.",
      },
      { type: "heading", text: "Bilder hochladen" },
      {
        type: "steps",
        items: [
          "Öffne Media > Media Library",
          "Klicke auf Upload oder ziehe Dateien per Drag & Drop",
          "Bilder werden automatisch in den öffentlichen Bucket hochgeladen",
          "Kopiere die URL über den Copy-Button",
        ],
      },
      { type: "heading", text: "Bilder in Komponenten verwenden" },
      {
        type: "text",
        text: "In Image-Feldern im Props Manager erscheint ein \"Media\" Button, der die Library öffnet. Alternativ kann eine URL direkt eingegeben werden.",
      },
      {
        type: "tip",
        text: "Verwende aussagekräftige Dateinamen — sie helfen beim Wiederfinden in der Library. Unterstützte Formate: JPG, PNG, WebP, SVG.",
      },
    ],
  },
  {
    id: "blog",
    title: "Blog",
    icon: "07",
    content: [
      { type: "heading", text: "Blog-System" },
      {
        type: "text",
        text: "Das Blog-System ermöglicht das Erstellen und Veröffentlichen von Beiträgen. Beiträge unterstützen Rich-Text-Inhalte, Bilder und Kategorien.",
      },
      { type: "heading", text: "Neuen Beitrag erstellen" },
      {
        type: "steps",
        items: [
          "Navigiere zu Blog > Neuer Beitrag",
          "Vergib einen Titel und Slug",
          "Schreibe den Inhalt im Editor",
          "Setze ein Titelbild und eine Beschreibung für SEO",
          "Wähle den Status (Draft/Published) und speichere",
        ],
      },
      {
        type: "tip",
        text: "Beiträge mit Status \"Draft\" sind nur im Admin sichtbar. Setze den Status auf \"Published\" um den Beitrag öffentlich zu machen.",
      },
    ],
  },
  {
    id: "users",
    title: "Benutzer",
    icon: "08",
    content: [
      { type: "heading", text: "Benutzerverwaltung" },
      {
        type: "text",
        text: "Unter User Management kannst du Benutzer anlegen, ihre Rollen verwalten und Berechtigungen zuweisen.",
      },
      { type: "heading", text: "Rollen" },
      {
        type: "list",
        items: [
          "Admin — Vollzugriff auf alle Bereiche des Admin Panels",
          "User — Standard-Benutzer mit Zugang zur App",
        ],
      },
      { type: "heading", text: "Benutzer anlegen" },
      {
        type: "steps",
        items: [
          "Öffne User Management > Add User",
          "Fülle Name, E-Mail und Passwort aus",
          "Weise eine Rolle zu",
          "Speichere — der Benutzer kann sich sofort einloggen",
        ],
      },
    ],
  },
  {
    id: "seo",
    title: "SEO-Manager",
    icon: "09",
    content: [
      { type: "heading", text: "SEO Manager" },
      {
        type: "text",
        text: "Enterprise-SEO-System auf Rank-Math-Niveau. Pro Seite können Meta-Tags, Open-Graph-Daten, Focus-Keywords, Schema.org-Typen und Robots-Meta verwaltet werden.",
      },
      { type: "heading", text: "SEO-Daten bearbeiten" },
      {
        type: "steps",
        items: [
          "Öffne SEO > SEO Manager",
          "Wähle die Seite aus der Liste (alle Seiten werden automatisch erkannt)",
          "Bearbeite Title, Description, OG-Image und weitere Meta-Tags",
          "Setze ein Focus-Keyword und optionale Synonyme für die SEO-Score-Analyse",
          "Wähle einen Schema.org-Typ (z.B. Article, LocalBusiness, Service, FAQPage)",
          "Konfiguriere Robots-Meta (z.B. noindex, nofollow) für Suchmaschinen-Steuerung",
          "Speichere — Änderungen sind sofort auf der Website aktiv (Cache: 10 Min)",
        ],
      },
      { type: "divider" },
      { type: "heading", text: "Focus-Keyword & SEO-Score" },
      {
        type: "text",
        text: "Der SEO-Score analysiert automatisch, wie gut eine Seite für das gesetzte Focus-Keyword optimiert ist. Faktoren: Keyword im Title, in der Description, Titel-Länge, Description-Länge, OG-Image vorhanden, Schema.org gesetzt.",
      },
      { type: "divider" },
      { type: "heading", text: "Schema.org / Structured Data" },
      {
        type: "list",
        items: [
          "Article — Blog-Beiträge, News",
          "WebPage — Standard-Webseiten",
          "LocalBusiness — Lokale Unternehmen mit Adresse",
          "Service — Dienstleistungsseiten",
          "Product — Produktseiten",
          "FAQPage — FAQ-Seiten mit Frage/Antwort-Paaren",
          "Person — Personenseiten / Über-Mich",
          "Event — Veranstaltungen",
          "BlogPosting — Blog-Beiträge (alternativ zu Article)",
          "BreadcrumbList — Breadcrumb-Navigation",
          "Organization — Unternehmensseiten",
        ],
      },
      { type: "divider" },
      { type: "heading", text: "Sitemap & Robots.txt" },
      {
        type: "text",
        text: "Sitemap und robots.txt werden automatisch generiert und sind unter /sitemap.xml bzw. /robots.txt erreichbar.",
      },
      {
        type: "list",
        items: [
          "Sitemap — Enthält alle veröffentlichten Seiten (statisch, Builder, Services, Blog) mit lastModified, changeFrequency und priority",
          "noIndex-Seiten — Seiten mit aktiviertem noIndex werden automatisch aus der Sitemap ausgeschlossen",
          "robots.txt — Erlaubt Crawling aller öffentlichen Seiten, blockiert /admin/, /api/ und /auth/",
          "Sitemap-URL — Wird automatisch in robots.txt referenziert",
        ],
      },
      {
        type: "tip",
        text: "Der Title sollte 50-60 Zeichen lang sein, die Description 150-160 Zeichen. Das OG-Image sollte 1200x630px groß sein. KI-Generierung für Title und Description ist verfügbar, wenn ein AI-Provider konfiguriert ist.",
      },
    ],
  },
  {
    id: "settings",
    title: "Einstellungen",
    icon: "10",
    content: [
      { type: "heading", text: "Globale Einstellungen" },
      {
        type: "text",
        text: "Unter Settings werden alle globalen Konfigurationen verwaltet: Module, E-Mail, Integrationen, Cookie-Banner, Code & CSS, Daten. Navbar, Info-Leiste und Footer liegen unter Navigation.",
      },
      { type: "divider" },
      { type: "heading", text: "Tab: Module" },
      {
        type: "text",
        text: "Module aktivieren oder deaktivieren bestimmte Bereiche der App. Deaktivierte Module werden aus der Navigation entfernt und ihre API-Endpunkte deaktiviert.",
      },
      { type: "divider" },
      { type: "heading", text: "Tab: E-Mail" },
      {
        type: "list",
        items: [
          "SMTP-Server-Konfiguration (Host, Port, Benutzername, Passwort)",
          "Absendername und E-Mail-Adresse",
          "E-Mail-Template-Parts (Header, Footer, Styling)",
          "Globale E-Mail-Benachrichtigungen aktivieren/deaktivieren",
        ],
      },
      { type: "divider" },
      { type: "heading", text: "Tab: Cookie-Banner" },
      { type: "text", text: "Consent-Banner der öffentlichen Seiten." },
      { type: "list", items: [
        "3 Varianten wählbar (Minimal, Classic, Floating) mit Live-Vorschau",
        "Backdrop-Blur, Reopen-Button (Position wählbar), Kategorien konfigurierbar",
        "Navbar, Info-Leiste und Footer wurden nach Navigation verschoben",
      ]},
      { type: "divider" },
      { type: "heading", text: "Tab: Code & CSS" },
      { type: "text", text: "Externe Scripts und globales CSS für Enterprise-Anpassungen." },
      { type: "list", items: [
        "Custom CSS — Wird global als <style>-Tag im <head> geladen",
        "Externe Scripts — JavaScript-Dateien oder Inline-Code einbinden",
        "Script-Position — head, body-start oder body-end",
        "Script-Strategie — async, defer, blocking oder inline",
        "Cookie-Kategorie — Script nur laden wenn entsprechende Cookie-Kategorie akzeptiert wurde",
        "Scripts können einzeln aktiviert/deaktiviert werden",
      ]},
      { type: "divider" },
      { type: "heading", text: "Tab: Daten" },
      { type: "text", text: "Datenbank-Export einzelner Tabellen als JSON oder CSV." },
      {
        type: "warning",
        text: "Ändere SMTP-Einstellungen nur wenn du weißt was du tust. Falsche Konfiguration kann dazu führen, dass keine E-Mails mehr versendet werden.",
      },
    ],
  },
  {
    id: "legal",
    title: "Rechtliches",
    icon: "11",
    content: [
      { type: "heading", text: "Rechtliche Seiten" },
      {
        type: "text",
        text: "Unter Legal können die rechtlichen Seiten der Website verwaltet werden: Impressum, Datenschutzerklärung, AGB und Nutzungsbedingungen.",
      },
      { type: "heading", text: "Seiten bearbeiten" },
      {
        type: "steps",
        items: [
          "Öffne Legal > Rechtliche Seiten",
          "Wähle die zu bearbeitende Seite aus",
          "Bearbeite den Inhalt im Editor",
          "Speichere — Änderungen sind sofort live",
        ],
      },
      {
        type: "warning",
        text: "Rechtliche Seiten müssen immer aktuell und korrekt sein. Lass Änderungen an Datenschutz und AGB im Zweifel von einem Anwalt prüfen.",
      },
    ],
  },

  // ── Termine ──────────────────────────────────────────────────────────
  {
    id: "termine",
    title: "Termine",
    icon: "12",
    content: [
      { type: "heading", text: "Termin- & Buchungssystem" },
      { type: "text", text: "Verwalte Services, Zeitfenster, Buchungen und Zugangscodes zentral im Admin. Kunden buchen öffentlich unter /booking." },
      { type: "divider" },
      { type: "heading", text: "Services" },
      { type: "text", text: "Unter Termine > Services erstellst du buchbare Angebote." },
      { type: "list", items: [
        "Name & Slug — URL-freundlicher Name (/booking?service=slug)",
        "Dauer — in Minuten (z.B. 60)",
        "Preis — optional, in Cent (9900 = 99 EUR) oder als Label ('Ab 99 EUR')",
        "Auth-Modus — none (offen), key_only (Einladungskey), registered_users (Login)",
        "Buchungsnummer erforderlich — zusätzliche Kontrolle via vorab generierter Codes",
        "Max pro Slot — wie viele Buchungen pro Zeitfenster und E-Mail-Adresse (die Gesamtkapazität steht am Slot)",
      ]},
      { type: "divider" },
      { type: "heading", text: "Zeitfenster (Slots)" },
      { type: "text", text: "Unter Termine > Slots legst du verfügbare Zeiten an." },
      { type: "list", items: [
        "Service auswählen, Datum, Start-/Endzeit, Kapazität",
        "Status: available, full, cancelled, blocked",
        "Bulk-Erstellung für wiederkehrende Zeiten möglich",
      ]},
      { type: "divider" },
      { type: "heading", text: "Kalender" },
      { type: "text", text: "Die Kalenderansicht zeigt alle Slots farbcodiert im Monatsüberblick. Klicke auf einen Tag für Details." },
      { type: "divider" },
      { type: "heading", text: "Buchungen" },
      { type: "text", text: "Alle eingegangenen Buchungen in einer Tabelle mit Status-Management." },
      { type: "list", items: [
        "Status ändern: confirmed, cancelled, no_show, completed",
        "Filter nach Service, Datum, Status",
        "Manuelle Buchung durch Admin möglich",
      ]},
      { type: "divider" },
      { type: "heading", text: "Codes & Keys" },
      { type: "list", items: [
        "Buchungsnummern — einmalig verwendbare Codes, optional an E-Mail gebunden",
        "Einladungskeys — UUID-basiert, optional mit Ablaufdatum und max. Nutzungen",
        "Batch-Generierung für beide Typen",
      ]},
      { type: "tip", text: "Das Terminsystem kann unter Einstellungen > Module aktiviert/deaktiviert werden. Bei Deaktivierung wird der Menüpunkt ausgeblendet und /booking zeigt einen Hinweis." },
    ],
  },

  // ── Nachrichten ──────────────────────────────────────────────────────
  {
    id: "nachrichten",
    title: "Nachrichten",
    icon: "13",
    content: [
      { type: "heading", text: "Nachrichten senden" },
      { type: "text", text: "Sende proaktiv E-Mails an Kunden mit eingebetteten Tool-Links direkt aus dem Admin." },
      { type: "divider" },
      { type: "heading", text: "Funktionsweise" },
      { type: "steps", items: [
        "Öffne Kontakt > Nachricht senden",
        "Gib E-Mail-Adresse, Betreff und Nachricht ein",
        "Füge optional Links ein: Kontaktformular, Termin buchen, Seite",
        "Vorschau prüfen und absenden",
      ]},
      { type: "divider" },
      { type: "heading", text: "Eingebettete Links" },
      { type: "text", text: "Jeder eingefügte Link erzeugt einen eindeutigen Tracking-Ref-Code (admin_message_refs). Damit kann nachvollzogen werden, welche Aktionen aus welcher Nachricht stammen." },
      { type: "list", items: [
        "Kontaktformular — Öffnet ein vorausgefülltes Kontaktformular",
        "Termin buchen — Link zur Buchungsseite",
        "Seite — Beliebige interne Seite verlinken",
      ]},
      { type: "tip", text: "SMTP muss konfiguriert sein (Einstellungen > E-Mail), damit Nachrichten tatsächlich versendet werden." },
    ],
  },

  // ── Komponenten-Referenz ─────────────────────────────────────────────
  {
    id: "komponenten",
    title: "Komponenten-Referenz",
    icon: "14",
    content: [
      { type: "heading", text: "Komponenten-Referenz" },
      { type: "text", text: "Alle verfügbaren Default-Komponenten für den Page Builder. Props werden über die Datenbank gesteuert — leere Felder werden nicht gerendert." },
      { type: "divider" },

      { type: "heading", text: "Heroes (hero/)" },
      { type: "list", items: [
        "hero1 — Fullscreen Hero mit Video/Bild-Hintergrund, Logo, Eyebrow, 2-zeiligem Titel, Primary/Secondary CTA",
        "hero1-withform — Hero1 mit integriertem Kontaktformular statt zweitem CTA",
        "hero2 — Split-Layout Hero (Text links, Bild rechts)",
        "hero3 — Zentrierter Hero mit großem Titel und Gradient-Overlay",
        "hero4 — Minimalistischer Hero mit Untertitel und Badge",
        "hero5 — Hero mit Hintergrundbild und schwebenden Stats-Karten",
        "hero6 — Asymmetrischer Hero mit diagonalem Bild-Split",
        "hero7 — Dunkler Hero mit animiertem Partikel-Hintergrund",
      ]},
      { type: "divider" },

      { type: "heading", text: "Inhalt & Struktur" },
      { type: "list", items: [
        "method-1 — Schritt-für-Schritt Methode/Prozess mit nummerierten Steps, Label, CTA",
        "coach-intro-1 — Personen-Vorstellung mit Bild, Badges, Social Proof, Dual-CTA",
        "audience-segments-1 — Zielgruppen-Sektion mit Feature-Liste und CTA",
        "app-showcase-1 — App-Feature-Showcase mit optionalem Phone-Frame",
        "content-block-1 — Flexibler Text-Block mit Titel, Inhalt, optionalem Bild und CTA",
        "image-text-split-1 — 50/50 Split mit Bild und Text, umkehrbare Reihenfolge",
        "text-with-image-cards-1 — Text-Sektion mit Bild-Karten-Grid",
        "divider-section-1 — Dekorativer Abschnitt-Trenner (Linie, Punkt, Welle, Gradient, Custom)",
      ]},
      { type: "divider" },

      { type: "heading", text: "Daten & Zahlen" },
      { type: "list", items: [
        "kpi-grid-1 — KPI-Grid mit animierten Zahlen (CountUp) und Icons",
        "before-after-1 — Einzelner Vorher/Nachher Vergleich mit Slider",
        "before-after-grid-1 — Carousel mit mehreren Vorher/Nachher-Karten",
        "countdown-timer-1 — Countdown zu einem Zieldatum mit Tagen/Stunden/Minuten/Sekunden",
      ]},
      { type: "divider" },

      { type: "heading", text: "Social Proof & Referenzen" },
      { type: "list", items: [
        "partners-strip-1 — Endlos-scrollender Partner/Logo-Strip mit Hover-Badges",
        "our-customers — Kunden-Testimonial-Sektion",
      ]},
      { type: "divider" },

      { type: "heading", text: "Kontakt & Interaktion" },
      { type: "list", items: [
        "contact-section-1 — Kontakt-Sektion mit Formular-Einbettung",
        "contact-form-view-1 — Standalone Kontaktformular (Template-basiert)",
        "newsletter1 — Newsletter-Anmeldung mit E-Mail-Feld",
        "faq-1 — FAQ-Akkordeon mit Frage/Antwort-Paaren",
      ]},
      { type: "divider" },

      { type: "heading", text: "About & Team" },
      { type: "list", items: [
        "cv-timeline-1 — Lebenslauf/Timeline mit Stationen",
        "instagram-grid-1 — Bildergalerie im quadratischen Raster",
      ]},
      { type: "divider" },

      { type: "heading", text: "Medien" },
      { type: "list", items: [
        "video-playlist-1 — Video-Playlist mit Thumbnail-Grid und Player",
      ]},
      { type: "divider" },

      { type: "heading", text: "Utilities" },
      { type: "list", items: [
        "fixed-section-jump — Sticky Section-Sprung-Navigation",
        "scroll-progress-widget — Scroll-Fortschrittsanzeige am Seitenrand",
      ]},
      { type: "divider" },

      { type: "heading", text: "Library-Komponenten (library/)" },
      { type: "text", text: "Erweiterte, animierte Komponenten mit Glow-Effekten, Parallax und Micro-Interactions:" },
      { type: "list", items: [
        "animated-hero-orbit-1 — Orbit-Animation Hero",
        "animated-feature-cards-hover-1 — Feature-Karten mit Hover-Effekt",
        "animated-gallery-parallax-1 — Parallax-Galerie",
        "animated-kpi-counter-style-1 — Stilisierte KPI-Counter",
        "animated-steps-glow-1 — Steps mit Glow-Effekt",
        "animated-cta-wave-1 — CTA-Banner mit Wellen-Animation",
        "feature-bento-1 — Bento-Grid Feature-Layout",
        "gallery-grid-modern-1 — Modernes Galerie-Grid",
        "blog-teaser-grid-1 — Blog-Teaser im Grid",
        "contact-card-map-1 — Kontakt-Karte mit Karteneinbettung",
        "cta-banner-glass-1 — Glasmorphism CTA-Banner",
        "faq-split-1 — FAQ im Split-Layout",
        "process-timeline-cards-1 — Prozess-Timeline in Karten",
        "quote-spotlight-1 — Zitat-Spotlight",
        "services-grid-1 — Service-Grid",
        "steps-zigzag-1 — Zigzag Steps",
        "team-showcase-1 — Team-Showcase",
      ]},

      { type: "tip", text: "Alle Komponenten-Props können pro Seite im Props Manager (/admin/pagebuilder/props) individuell überschrieben werden. Leere Felder werden nie gerendert." },
    ],
  },

  // ── Module ───────────────────────────────────────────────────────────
  {
    id: "module",
    title: "Module",
    icon: "15",
    content: [
      { type: "heading", text: "Module aktivieren / deaktivieren" },
      { type: "text", text: "Unter Einstellungen > Module kannst du bestimmte Funktionsbereiche ein- und ausschalten." },
      { type: "divider" },
      { type: "heading", text: "Verfügbare Module" },
      { type: "list", items: [
        "Termine / Kalender — Buchungssystem mit Services, Slots und Kalenderansicht",
      ]},
      { type: "divider" },
      { type: "heading", text: "Auswirkungen bei Deaktivierung" },
      { type: "list", items: [
        "Admin — Der Menüpunkt wird im Admin-Panel ausgeblendet",
        "Frontend — Die öffentliche Seite (/booking) zeigt einen Hinweis, dass das Feature derzeit deaktiviert ist",
        "API — Endpunkte geben 404 zurück",
      ]},
      { type: "tip", text: "Module können jederzeit wieder aktiviert werden — Daten bleiben erhalten." },
    ],
  },

  // ── Analytics ──────────────────────────────────────────────────────────
  {
    id: "analytics",
    title: "Analyse",
    icon: "16",
    content: [
      { type: "heading", text: "Analytics Dashboard" },
      { type: "text", text: "Integriertes Analytics-System ohne externe Abhängigkeiten. Alle Daten werden DSGVO-konform in der eigenen Datenbank gespeichert." },
      { type: "divider" },
      { type: "heading", text: "Erfasste Daten" },
      { type: "list", items: [
        "Seitenaufrufe — Pfad, Query-Parameter, Seitentitel",
        "Sessions — Einzigartige Session-IDs pro Browser-Sitzung",
        "Besucher — Einzigartige Visitor-IDs (persistent via localStorage)",
        "Referrer — Herkunft des Besuchers (URL + Host)",
        "UTM-Parameter — source, medium, campaign, term, content",
        "Gerätetyp — Desktop, Mobile, Tablet (aus User-Agent)",
        "Browser — Chrome, Safari, Firefox, Edge, etc.",
        "Betriebssystem — Windows, macOS, iOS, Android, Linux",
      ]},
      { type: "divider" },
      { type: "heading", text: "Dashboard-Ansichten" },
      { type: "list", items: [
        "KPI-Karten — Views, Unique Sessions, Tracked Paths, Views Today",
        "Trend-Chart — Tägliche Aufrufe als Balken- oder Liniendiagramm (7/14/30/60/90 Tage)",
        "Top Seiten — Meistbesuchte Seiten mit Prozentanteil",
        "Top Referrer — Herkunftsseiten der Besucher",
        "UTM Sources — Tracking-Quellen aus Kampagnen",
        "Gerätetypen — Pie-Chart: Desktop vs. Mobile vs. Tablet",
        "Browser — Pie-Chart: Browserverteilung",
        "Betriebssysteme — Pie-Chart: OS-Verteilung",
      ]},
      { type: "divider" },
      { type: "heading", text: "Tracking-Integration" },
      { type: "text", text: "Das Tracking wird automatisch in allen öffentlichen Route-Gruppen geladen: (default) und (landing). Keine manuelle Einrichtung nötig." },
      { type: "tip", text: "Es wird bewusst keine IP-Adresse gespeichert und kein externer Geo-Dienst aufgerufen — die Reichweitenmessung bleibt vollständig auf dem eigenen Server. Wer Länder-Statistiken braucht, bindet eine lokale GeoIP-Datenbank ein und ergänzt vorher Cookie-Banner-Text und Datenschutzerklärung." },
    ],
  },

];

// ---------------------------------------------------------------------------
// Block Renderers
// ---------------------------------------------------------------------------

function DocBlockRenderer({ block }: { block: DocBlock }) {
  switch (block.type) {
    case "heading":
      return <h3 className="mt-8 text-lg font-semibold first:mt-0">{block.text}</h3>;
    case "text":
      return <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{block.text}</p>;
    case "list":
      return (
        <ul className="mt-3 space-y-1.5">
          {block.items.map((item, i) => {
            const [bold, ...rest] = item.split(" — ");
            return (
              <li key={i} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>
                  {rest.length > 0 ? (
                    <>
                      <span className="font-medium text-foreground">{bold}</span>
                      {" — "}
                      {rest.join(" — ")}
                    </>
                  ) : (
                    item
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      );
    case "steps":
      return (
        <ol className="mt-3 space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                {i + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      );
    case "tip":
      return (
        <div className="mt-4 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
          <p className="text-sm leading-relaxed text-foreground">
            <span className="mr-1.5 font-semibold text-primary">Tipp:</span>
            {block.text}
          </p>
        </div>
      );
    case "warning":
      return (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3">
          <p className="text-sm leading-relaxed text-foreground">
            <span className="mr-1.5 font-semibold text-red-400">Achtung:</span>
            {block.text}
          </p>
        </div>
      );
    case "code":
      return (
        <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-background/80 p-3 text-xs">
          <code>{block.text}</code>
        </pre>
      );
    case "divider":
      return <hr className="my-6 border-border/60" />;
  }
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function AdminDocsPage() {
  const [activeSection, setActiveSection] = useState(DOCS[0].id);
  const currentDoc = DOCS.find((d) => d.id === activeSection) ?? DOCS[0];

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <section className="rounded-md border border-border bg-card p-6">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold">Dokumentation</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Alles was du wissen musst, um das Admin Panel effektiv zu nutzen.
        </p>
      </section>

      <div className="mt-6 flex gap-6">
        {/* Sidebar Navigation */}
        <nav className="hidden w-56 shrink-0 md:block">
          <div className="sticky top-24 space-y-1">
            {DOCS.map((doc) => (
              <button
                key={doc.id}
                onClick={() => setActiveSection(doc.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                  activeSection === doc.id
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
                    activeSection === doc.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {doc.icon}
                </span>
                {doc.title}
              </button>
            ))}
          </div>
        </nav>

        {/* Mobile selector */}
        <div className="w-full md:hidden">
          <select
            value={activeSection}
            onChange={(e) => setActiveSection(e.target.value)}
            className="mb-4 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
          >
            {DOCS.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.icon}. {doc.title}
              </option>
            ))}
          </select>
        </div>

        {/* Content */}
        <article className="min-w-0 flex-1 rounded-md border border-border bg-card p-6 md:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              {currentDoc.icon}
            </span>
            <h2 className="text-xl font-semibold">{currentDoc.title}</h2>
          </div>
          <div className="mt-6">
            {currentDoc.content.map((block, i) => (
              <DocBlockRenderer key={i} block={block} />
            ))}
          </div>
        </article>
      </div>
    </main>
  );
}
