# DESIGN — Smith Visuals

Incumbent world (aus der Originalseite übernommen und verfeinert): **dunkles Kino**. Schwarz, Papierweiß, ein Rot.

## Tokens (`frontend/app/globals.css`, Scope `.smith`)
| Token | Wert | Utility |
|---|---|---|
| Ink (Hintergrund) | `#060709` | `bg-sv-ink` |
| Paper (Text) | `#f2efea` | `text-sv-paper` |
| Rot (Marke) | `#a11919` | `bg-sv-red` |
| Rot hell (Akzent, Text auf Schwarz) | `#e14545` | `text-sv-red-bright` |
| Linie | `rgb(242 239 234 / .1)` | `border-sv-line` |
| Gedimmt | `rgb(242 239 234 / .56)` | `text-sv-dim` |
Radius ~0, Buttons eckig. Feines Filmkorn global (`.sv-grain`).

## Typo
- **League Gothic** (`font-league`, alle h1–h4 automatisch, uppercase, line-height .95) — Filmplakat.
- **Geist** (`font-geist`) für Fließtext.
- Eyebrow: `.sv-eyebrow` (rote Punkt-Marke, gesperrt, 0.72rem).

## Bausteine (`frontend/components/smith/`)
`ui.tsx` (ButtonLink, SectionHeading, PageHero, CtaBand, Container) · `hover-video.tsx` (Standbild + stummer Loop) ·
`project-card.tsx` · `portfolio-grid.tsx` · `project-gallery.tsx` (Raster + Lightbox) · `testimonials.tsx` ·
`rotating-words.tsx` · `youtube-facade.tsx` · `site-header.tsx` · `site-footer.tsx` · `site-shell.tsx`.
Scroll-Reveal: `Reveal` aus `components/site/motion.tsx` (respektiert reduced motion).

## Medien
`frontend/public/media/projekte/<slug>/<name>.mp4|.webp|-preview.mp4` (540p-Quellen, Poster, 4s-Loops),
`/media/showreel/showreel.mp4`, `/media/kunden/*` (Logos), `/media/about/*` (Portrait, Instagram „Am Set“).

## Inhalte
Alle Texte sind Code-Defaults in `frontend/lib/site/*-content.ts`, editierbar im Admin (/admin/seiten),
Schemas in `frontend/lib/site/schemas/*`. Neue Felder → Default + Schema + Seed (`lib/db/seed.sql`) gemeinsam ändern.
