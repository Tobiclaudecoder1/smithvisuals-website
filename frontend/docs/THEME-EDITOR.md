# Theme-Editor — Plan

Status: **geplant**, nicht implementiert. Ziel: Farben, Radius und Schrift der
Site im Admin ändern, ohne Code anzufassen — und zwar so, dass die Werte
**überall** greifen, nicht nur dort, wo jemand daran gedacht hat.

## 1. Was schon da ist (und warum das der ganze Trick ist)

`app/globals.css` definiert alle Tokens zweimal (`:root` = light, `.dark`) und
mappt sie in `@theme inline` auf Tailwind-v4-Farben:

```css
:root      { --primary: hsl(20 14% 16%); … }
.dark      { --primary: hsl(24 92% 54%); … }
@theme inline { --color-primary: var(--primary); … }
```

Folge: **jede** Utility-Klasse `bg-primary` / `text-muted-foreground` /
`border-border` löst zur Laufzeit auf `var(--primary)` auf. Wer die CSS-Variable
überschreibt, ändert die ganze Site — ohne Rebuild, ohne Tailwind-Regeneration,
ohne neue Klassen.

`components/ui/**` (shadcn) ist bereits **komplett token-basiert** — 0 Treffer
für harte Palette-Klassen. Der Theme-Editor deckt damit ab Tag 1 jeden Button,
jedes Input, jede Card, jeden Dialog ab.

Das Problem sitzt woanders — siehe Abschnitt 5.

## 2. Mechanik: ein `<style>`-Tag, sonst nichts

```
system_settings['theme_config']  →  getSetting/setSetting (lib/settings/settings-store.ts)
        ↓ gelesen im Root-Layout
<head><style>:root{--primary:…} .dark{--primary:…}</style></head>
        ↓ überschreibt globals.css (gleiche Spezifität, spätere Quelle)
alles
```

- **Keine neue Tabelle.** `system_settings` ist der bestehende jsonb-Bag,
  `getSetting`/`setSetting` sind die bestehenden Helfer.
- **Kein Build-Step, kein CSS-File-Write, kein Restart.** Die Tokens sind
  Laufzeit-CSS-Variablen; ein Style-Tag im `<head>` reicht.
- **globals.css bleibt der Default.** Ist `theme_config` nicht gesetzt oder die
  DB unten, rendert die Site exakt wie heute. Kein Flash, kein Fallback-Code.
- Kein `next/head`-Flicker: das Layout ist Server-Component, das Style-Tag ist
  im initialen HTML.

```tsx
// app/layout.tsx — in <head>, NACH den JSON-LD-Scripts
const theme = await getThemeConfig();          // lib/theme/theme-store.ts
{theme && <style dangerouslySetInnerHTML={{ __html: themeToCss(theme) }} />}
```

`themeToCss()` serialisiert **nur** Keys aus der Allowlist (Abschnitt 3) und
**nur** validierte Farbwerte — kein Passthrough von User-Input in CSS.
Injection-Grenze: `dangerouslySetInnerHTML` mit DB-Inhalt ist nur dann harmlos,
wenn Key *und* Value serverseitig gegen die Allowlist bzw. das Farbformat
geprüft werden. Das ist Pflicht, nicht Kür.

### Cache

Root-Layout ist gecacht. Die Save-Action ruft nach Erfolg
`revalidatePath("/", "layout")` — dasselbe Muster wie
`saveCookieBannerConfig` in `app/(admin)/admin/settings/appearance/page.tsx`.

## 3. Datenmodell

```ts
// lib/theme/types.ts
export type ThemeConfig = {
  light: Partial<Record<ThemeToken, string>>;  // "hsl(24 92% 52%)"
  dark:  Partial<Record<ThemeToken, string>>;
  radius: string;                              // "0.75rem"
  fontBody: FontKey;                           // "inter" | "geist" | …
  fontHeading: FontKey;
  mode: "light" | "dark" | "system" | "user";  // siehe 6.
};
```

`ThemeToken` ist eine **feste Union**, abgeleitet aus dem, was `globals.css`
heute definiert — nichts anderes ist editierbar:

| Gruppe | Tokens |
|---|---|
| Basis | `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground` |
| Marke | `primary`, `primary-foreground`, `secondary`, `secondary-foreground` |
| Akzent | `accent`, `accent-foreground`, `accent-ink`, `accent-gold` |
| Neutral | `muted`, `muted-foreground`, `border`, `input`, `ring` |
| Status | `destructive`, `destructive-foreground` |
| Charts | `chart-1` … `chart-5` |
| Sidebar | `sidebar`, `sidebar-foreground`, `sidebar-primary`, `sidebar-primary-foreground`, `sidebar-accent`, `sidebar-accent-foreground`, `sidebar-border`, `sidebar-ring` |
| Header-Lockup | `header-brand-top`, `header-brand-grad-start`, `header-brand-grad-end`, `header-brand-top-dark`, `header-brand-grad-start-dark`, `header-brand-grad-end-dark` |

Die Liste steht **einmal** in `lib/theme/tokens.ts` (mit Label + Gruppe +
Default) und speist Editor-UI, Validator und Serializer. Kein zweiter Ort.

> `--accent-ink` ist kein Duplikat von `--accent`: `#F57A26` auf Weiß hat nur
> ~2.6:1. `--accent` ist für Flächen/Rahmen/Icons, `--accent-ink` für **Text**
> auf hellem Grund (~4.7:1, WCAG AA). Der Editor muss das im Label sagen,
> sonst setzt der erste Admin beide gleich und kippt die Kontraste.

### Validierung (Trust Boundary)

Server-seitig, in der Save-Action, nicht nur im Client:
- Key ∈ Allowlist, sonst verwerfen.
- Wert matcht `hsl(<n> <n>% <n>%)` oder `#rrggbb` oder `rgb(n n n)` — ein
  strikter Regex, danach normalisieren. Alles andere: Feld verwerfen, nicht
  „durchreichen".
- `radius` matcht `^\d+(\.\d+)?rem$`, geklemmt auf 0–2rem.
- `fontBody`/`fontHeading` ∈ `FONTS`-Registry-Keys.

## 4. Admin-Seite

**Route:** `/admin/settings/theme` (neu). `appearance` bleibt der
Cookie-Banner — der Routen-Name ist dort bewusst historisch, nicht neu belegen.

Dateien:

```
app/(admin)/admin/settings/theme/page.tsx      Server Component + Save-Action
app/(admin)/admin/settings/theme/doc.md        Pflicht (Repo-Konvention)
components/admin/settings/theme-settings.tsx   Client-Editor
lib/theme/tokens.ts                            Allowlist + Defaults + Labels
lib/theme/types.ts
lib/theme/theme-store.ts                       get/save über settings-store
lib/theme/fonts.ts                             FONTS-Registry (siehe 7.)
```

**Authz — eiserne Regel:** `requireAdminAccess()` steht **in der Server
Action**, nicht nur im `(admin)`-Layout. Jede `"use server"`-Funktion ist ein
eigener POST-Endpoint. Nach der Implementierung `pnpm check guards` laufen
lassen; die Action darf dort *nicht* in der Allowlist landen.
Lesen ist ungeguarded (das Theme rendert ohnehin öffentlich) — das ist die
gleiche Begründung wie bei footer/navbar/cookie-config.

### UI

- Tokens nach Gruppe in Accordions, pro Token ein `<input type="color">` +
  Textfeld. Native Color-Input, keine Picker-Dependency.
- Tabs Light / Dark.
- **Live-Preview ohne iframe:** die Draft-Werte als Inline-Style auf einen
  Preview-Container legen — `<div style={{ "--primary": draft.primary, … }}>`
  mit ein paar echten Components (Button, Card, Badge, Input) darin. CSS-Vars
  kaskadieren, das kostet null Infrastruktur.
- **Kontrast-Warnung** bei den Paaren, die als Paar gedacht sind
  (`background`/`foreground`, `primary`/`primary-foreground`,
  `card`/`card-foreground`, `accent-ink` gegen `background`): WCAG-Ratio
  berechnen, unter 4.5:1 eine sichtbare Warnung. **Warnung, kein Block** — es
  gibt legitime Fälle (große Headline-Farben), aber stillschweigend eine
  unlesbare Site ausliefern ist kein Feature.
- **Presets**: 3–4 fertige Paletten als Buttons („Neutral", „Warm", „Blau",
  „Kontrastreich"). Das ist der Weg, den 90 % der Nutzer nehmen; der
  Token-Editor darunter ist für den Rest.
- **Zurücksetzen**: löscht `theme_config` (statt Defaults reinzuschreiben) →
  globals.css greift wieder. Ein Klick, kein Zustand, den man pflegen muss.

## 5. Der eigentliche Aufwand: 86 Dateien ignorieren die Tokens

Bestandsaufnahme (Stand dieses Plans):

| Fund | Menge |
|---|---|
| Harte Tailwind-Palette-Klassen (`bg-blue-600`, `text-gray-500`, …) in `app/` + `components/` | **833 Treffer in 86 Dateien** |
| Hex-Literale in `.ts`/`.tsx` | **164** |
| `components/ui/**` (shadcn) | **0** — sauber |

Ohne diesen Schritt ist der Theme-Editor eine Lüge: der Admin stellt Blau ein
und die halbe Seite bleibt orange.

### Migration in drei Wellen, nach Sichtbarkeit sortiert

**Welle 1 — öffentliche Seite** (was der Besucher sieht):
`components/pagebuilder/default-components/**` (v. a. `hero/*`),
`components/site/**`, `components/testimonials`, `components/quiz`.

**Welle 2 — Admin-Chrome**: `components/admin/**`, `app/(admin)/**`.
Niedrigere Priorität, aber `--radius` im `.admin-scope` zeigt, dass der Admin
bewusst mit-thematisiert ist.

**Welle 3 — legitime Ausnahmen dokumentieren**, nicht migrieren:
- `app/manifest.ts`, `app/layout.tsx` (`viewport.themeColor`) — brauchen echte
  Hex-Werte, CSS-Vars gehen dort nicht. **Sollten aus dem Theme kommen**:
  `themeColor` aus `theme_config.light.background` ableiten, sonst steht die
  Browser-UI-Farbe quer zum Theme.
- `app/global-error.tsx` — rendert ohne Layout und damit ohne Token-Style-Tag.
  Harte Farben sind hier korrekt.
- `lib/pdf/config.ts`, `lib/qr-codes/**` — PDF/PNG-Rendering außerhalb des
  Browsers, keine CSS-Vars. Kandidat für später: Theme-Farben in den
  PDF-Generator durchreichen.
- Farbwähler-UI selbst (`prop-editor.tsx`, `qr-code-editor.tsx`,
  `appearance-settings.tsx`) — die Hex-Strings *sind* dort die Daten.

### Mapping-Regel (damit die Migration nicht zur Geschmacksfrage wird)

| Vorher | Nachher |
|---|---|
| `bg-white` / `bg-gray-50` | `bg-background` bzw. `bg-card` / `bg-muted` |
| `text-gray-900` / `text-black` | `text-foreground` |
| `text-gray-500/600` | `text-muted-foreground` |
| `border-gray-200/300` | `border-border` |
| `bg-orange-500`, `text-orange-600` | `bg-accent` / `text-accent-ink` |
| `bg-blue-600` (Primäraktion) | `bg-primary text-primary-foreground` |
| `bg-red-*` (Fehler/Löschen) | `bg-destructive text-destructive-foreground` |
| `bg-green-*` (Erfolg) | **neues Token** `success` / `success-foreground` |
| `bg-yellow-*`/`amber-*` (Warnung) | **neues Token** `warning` / `warning-foreground` |

`success` und `warning` fehlen heute in `globals.css` — sie werden gebraucht,
sobald man Status-Grün/Gelb nicht mehr hart schreiben will. In beiden Blöcken
(`:root`, `.dark`) plus `@theme inline` ergänzen, dann in die Allowlist.

### Enforcement — sonst wächst es zurück

Neues Script `scripts/check-theme-tokens.ts`, verdrahtet als
`pnpm check theme-tokens`, exakt im Stil der bestehenden `check:*`-Scripts:

- Scannt `app/` + `components/` auf Palette-Klassen und Hex-Literale.
- Ausnahmen stehen **namentlich** in einer Allowlist im Script — ein Eintrag ist
  eine bewusste, reviewbare Entscheidung (dasselbe Prinzip wie
  `check-action-guards.mjs`).
- Läuft anfangs als Report (Zahl muss sinken), wird nach Welle 2 hart.

## 6. Dark Mode — Teil des Editors, nicht später

`app/layout.tsx` fährt heute `<ThemeProvider forcedTheme="light">` und
`viewport.colorScheme = "light"`. Die `.dark`-Tokens in `globals.css` sind
vollständig gepflegt, aber **tot**. Das wird mitgefixt: das Frontend kann
beides, der Toggle funktioniert.

### Ein Setting, vier Modi

```ts
type ThemeMode = "light" | "dark" | "system" | "user";
```

| Modus | Verhalten öffentlich | Toggle sichtbar |
|---|---|---|
| `light` | fest hell | nein |
| `dark` | fest dunkel | nein |
| `system` | folgt `prefers-color-scheme` | nein |
| `user` | Startwert = System, Besucher entscheidet | **ja** |

Das ist genau die Anforderung: Admin **stellt den Mode fest ein** — oder wählt
`user` und blendet damit den Toggle für Besucher ein. Ein Dropdown, kein
zweites Feature.

### Layout

```tsx
<ThemeProvider
  attribute="class"
  defaultTheme={mode === "user" || mode === "system" ? "system" : mode}
  forcedTheme={mode === "light" || mode === "dark" ? mode : undefined}
  enableSystem
  disableTransitionOnChange
>
```

Dazu `viewport.colorScheme` mitziehen (`"light"` → `"light dark"`, sobald der
Mode nicht fest hell ist), sonst rendern Browser-Formularelemente und Scrollbars
im dunklen Theme weiter hell.

### Toggle-Component

`components/site/theme-toggle.tsx` — existiert noch nicht, muss gebaut werden.
Klein halten:

- `"use client"`, `useTheme()` aus `next-themes`, Sonne/Mond-Icon aus `lucide-react`.
- **Hydration:** `next-themes` kennt das Theme erst nach Mount. Ohne
  `mounted`-Guard rendert der Server das falsche Icon und React meckert.
  Vor dem Mount ein neutrales Platzhalter-Icon gleicher Größe — sonst springt
  das Layout.
- Rendert `null`, wenn `mode !== "user"`. Die Entscheidung fällt serverseitig
  im Header/Footer, nicht im Client.
- Platz: Navbar (Desktop + Mobile-Menü). `lib/navbar/types.ts` bekommt kein
  eigenes Feld dafür — der Mode aus `theme_config` ist die einzige Quelle.
- a11y: `<button>` mit `aria-label`, kein `<div onClick>`.

### Was die Dark-Migration zusätzlich kostet

Heute stehen **144 `dark:`-Varianten in 36 Dateien**. Token-basierte Components
brauchen keine — die Tokens flippen selbst. Jede verbliebene `dark:`-Klasse ist
entweder ein Rest harter Palette-Farben (fällt mit Welle 1/2 aus Abschnitt 5
weg) oder eine bewusste Ausnahme. Erst wenn `mode: dark` real ausgeliefert wird,
fällt auf, wo das Dark-Theme nie jemand angesehen hat — deshalb gehört ein
Durchklicken der öffentlichen Seiten im Dark-Mode in Welle 1, nicht danach.

## 7. Schriften

`next/font` verlangt **statische** Imports zur Build-Zeit — beliebige
Google-Fonts aus der DB zu laden geht nicht. Also eine feste Registry:

```ts
// lib/theme/fonts.ts
import { Inter, Geist, Manrope, Source_Serif_4, Lora, IBM_Plex_Mono } from "next/font/google";
export const FONTS = { inter: {...}, geist: {...}, … };  // key → { font, label }
```

Layout wählt daraus per `theme.fontBody` / `theme.fontHeading` und hängt die
`.variable`-Klassen an `<body>`. Die Tokens `--font-body` / `--font-heading`
existieren bereits und werden in `globals.css` schon überall referenziert
(inkl. `--font-i18n`-Fallback-Kette für CJK/Arabisch — die bleibt unangetastet).

```
// Feste 6er-Font-Registry statt dynamischer Font-Loader.
// Ceiling: neue Schrift = ein Zeilen-Eintrag + Deploy. Erst wenn Kunden
// wirklich beliebige Fonts wollen, auf self-hosted @font-face + Upload wechseln.
```

## 8. Reihenfolge

1. `lib/theme/*` (Tokens, Types, Store, Validator) + Style-Tag im Root-Layout.
   Ab hier greift das Theme technisch — noch ohne UI.
2. Mode-Verdrahtung: `forcedTheme`/`defaultTheme`/`colorScheme` aus
   `theme.mode` statt hart `"light"`, plus `components/site/theme-toggle.tsx`
   in der Navbar. Ab hier ist Dark Mode real erreichbar.
3. `/admin/settings/theme` mit Mode-Dropdown, Presets, Token-Editor (Light/Dark),
   Preview + `doc.md`. → **Ab hier ist es für den Nutzer fertig.**
4. `success`/`warning`-Tokens ergänzen, `check:theme-tokens` als Report.
5. Migration Welle 1 (öffentliche Seite) — **inkl. Durchklicken im Dark-Mode**,
   danach Check auf hart schalten.
6. Migration Welle 2 (Admin).
7. `themeColor` in `viewport`/`manifest` aus dem Theme ableiten.

Schritte 1–3 sind ein Nachmittag. 5–6 sind die Arbeit — und der Unterschied
zwischen „es gibt einen Theme-Editor" und „das Theme gilt".

## 9. Selbst-Check

Ein Script, Repo-Konvention (`scripts/check-*.ts`, assert-basiert):
`themeToCss()` mit (a) validem Config → erwartetes CSS, (b) Config mit
Fremd-Key und `</style>`-Payload im Wert → beides muss rausfliegen. Das ist die
einzige nicht-triviale Logik im Feature, alles andere ist Formular.

## 10. Bewusst nicht drin

- **Mehrere Themes / Theme-Wechsel pro Seite.** Ein Theme pro Installation.
  Kommt bei Bedarf als weiterer `system_settings`-Key.
- **Freies CSS-Feld im Admin.** Dafür gibt es bereits
  `/admin/settings/code` (Script-Injection, consent-gated).
- **Theme-Import/Export als Datei.** Der jsonb-Wert lässt sich per psql
  kopieren; ein Upload-Flow lohnt erst bei mehreren Installationen.
- **Farbwähler-Library.** `<input type="color">` kann das.
