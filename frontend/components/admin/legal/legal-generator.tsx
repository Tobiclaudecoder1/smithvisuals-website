"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  LEGAL_PAGE_TITLES,
  generateLegalHtml,
  missingProfileFields,
  type GeneratableLegalKey,
  type LegalLang,
  type LegalProfile,
} from "@/lib/legal/generator";
import { AlertTriangle, CheckCircle2, Loader2, Save, Sparkles, X } from "lucide-react";

type Field = {
  key: keyof LegalProfile;
  label: string;
  hint?: string;
  wide?: boolean;
  /** Nur für diese Seiten-Typen relevant — sonst wird das Feld ausgeblendet. */
  only?: readonly GeneratableLegalKey[];
};

type Group = { title: string; note?: string; only?: readonly GeneratableLegalKey[]; fields: Field[] };

const GROUPS: Group[] = [
  {
    title: "Betreiber",
    note: "Pflichtangaben nach § 5 DDG.",
    fields: [
      { key: "operatorName", label: "Name / Firma" },
      { key: "legalForm", label: "Rechtsform", hint: "z. B. GmbH, e. K., UG" },
      { key: "street", label: "Straße und Hausnummer" },
      { key: "postalCode", label: "PLZ" },
      { key: "city", label: "Ort" },
      { key: "country", label: "Land" },
    ],
  },
  {
    title: "Vertretung und Register",
    note: "Bei juristischen Personen Pflicht, bei Einzelunternehmen leer lassen.",
    fields: [
      { key: "representative", label: "Vertretungsberechtigte Person" },
      { key: "registerCourt", label: "Registergericht", hint: "z. B. Amtsgericht Braunschweig" },
      { key: "registerNumber", label: "Registernummer", hint: "z. B. HRB 12345" },
      { key: "vatId", label: "USt-IdNr.", hint: "§ 27a UStG, z. B. DE123456789" },
    ],
  },
  {
    title: "Kontakt",
    fields: [
      { key: "email", label: "E-Mail" },
      { key: "phone", label: "Telefon" },
      { key: "website", label: "Website", hint: "z. B. example.com" },
    ],
  },
  {
    title: "Aufsicht und Berufsrecht",
    note: "Nur bei zulassungspflichtigen Tätigkeiten und reglementierten Berufen.",
    fields: [
      { key: "supervisoryAuthority", label: "Aufsichtsbehörde", wide: true },
      {
        key: "professionalInfo",
        label: "Berufsrechtliche Angaben",
        hint: "Berufsbezeichnung, Kammer, geltende Regelungen",
        wide: true,
      },
      {
        key: "contentResponsible",
        label: "Inhaltlich verantwortlich",
        hint: "§ 18 Abs. 2 MStV — leer heißt: Vertretung bzw. Betreiber",
        wide: true,
      },
    ],
  },
  {
    title: "Vertragliches",
    note: "Fließt in AGB und Nutzungsbedingungen ein.",
    only: ["agb", "nutzungsbedingungen"],
    fields: [
      {
        key: "contractSubject",
        label: "Vertragsgegenstand",
        hint: "Satzfortsetzung von „Gegenstand des Vertrags sind …“",
        wide: true,
      },
      {
        key: "paymentMethods",
        label: "Zahlungsarten",
        hint: "z. B. Rechnung, SEPA-Lastschrift, PayPal",
        wide: true,
        only: ["agb"],
      },
      {
        key: "deliveryTime",
        label: "Leistungszeitraum",
        hint: "Satzfortsetzung von „innerhalb von …“",
        only: ["agb"],
      },
      {
        key: "jurisdiction",
        label: "Gerichtsstand",
        hint: "Nur gegenüber Unternehmern wirksam (§ 38 ZPO)",
        only: ["agb"],
      },
    ],
  },
  {
    title: "Dienstleister",
    note: "Auftragsverarbeiter nach Art. 28 DSGVO — Name und Sitz.",
    only: ["datenschutz"],
    fields: [
      {
        key: "hostingProvider",
        label: "Hosting",
        hint: "z. B. Hetzner Online GmbH, Gunzenhausen",
        wide: true,
      },
      { key: "mailProvider", label: "E-Mail-Versand", wide: true },
      {
        key: "paymentProvider",
        label: "Zahlungsdienstleister",
        hint: "Nur relevant, wenn Bestellungen aktiv sind",
        wide: true,
      },
      {
        key: "dataProtectionOfficer",
        label: "Datenschutzbeauftragte(r)",
        hint: "Nur falls bestellt — sonst leer lassen",
        wide: true,
      },
    ],
  },
];

/** Verarbeitungen, die je einen eigenen Abschnitt in der Datenschutzerklärung erzeugen. */
const PROCESSING_TOGGLES = [
  { key: "usesAccounts", label: "Nutzerkonten", hint: "Registrierung und Login" },
  { key: "usesContactForm", label: "Kontaktformular", hint: "Anfragen per Formular oder E-Mail" },
  { key: "usesBookings", label: "Terminbuchung", hint: "Termine und Buchungen" },
  { key: "usesNewsletter", label: "Newsletter", hint: "Versand im Double-Opt-in" },
  { key: "usesShop", label: "Bestellungen", hint: "Shop und Zahlungsabwicklung" },
  { key: "usesAnalytics", label: "Reichweitenmessung", hint: "Eigene Statistik, ohne IP" },
] as const satisfies readonly { key: keyof LegalProfile; label: string; hint: string }[];

const CUSTOMER_TYPES = [
  { value: "consumer", label: "Verbraucher" },
  { value: "business", label: "Unternehmen" },
  { value: "both", label: "Beide" },
] as const;

const DISPUTE_STANCES = [
  { value: "none", label: "Nicht bereit" },
  { value: "willing", label: "Freiwillig bereit" },
  { value: "obliged", label: "Gesetzlich verpflichtet" },
] as const;

/**
 * Wo die Vorlage an ihre Grenze kommt. Das Impressum ist mechanisch und
 * braucht keinen Hinweis — die drei anderen schon.
 */
const WARNINGS: Partial<Record<GeneratableLegalKey, React.ReactNode>> = {
  agb: (
    <>
      Die AGB sind eine <strong>Vorlage für den Standardfall</strong>, keine Rechtsberatung.
      Sie decken weder Branchenbesonderheiten noch Abo-, Miet- oder Plattformmodelle ab und
      enthalten keine Widerrufsbelehrung im gesetzlichen Wortlaut. Vor dem Livegang
      anwaltlich prüfen lassen.
    </>
  ),
  datenschutz: (
    <>
      Die Erklärung beschreibt <strong>nur die unten angehakten Verarbeitungen</strong>.
      Bindest du weitere Dienste ein — Karten, Videos, externe Schriftarten, Werbe- oder
      Trackingtools —, fehlen deren Abschnitte und die Erklärung ist unvollständig. Bei
      Verarbeitung besonderer Datenkategorien oder Übermittlung in Drittländer reicht die
      Vorlage nicht.
    </>
  ),
  nutzungsbedingungen: (
    <>
      Vorlage für ein redaktionelles Angebot mit optionalen Nutzerkonten. Für Marktplätze,
      Communitys mit Moderationspflichten oder Software-as-a-Service braucht es
      weitergehende Regelungen.
    </>
  ),
};

type Props = {
  pageKey: GeneratableLegalKey;
  lang: LegalLang;
  initialProfile: LegalProfile;
  saveProfile: (profile: LegalProfile) => Promise<{ error: string | null }>;
  /** Schreibt das erzeugte HTML in den Editor daneben — gespeichert wird dort. */
  onApply: (html: string) => void;
};

export default function LegalGenerator({
  pageKey,
  lang,
  initialProfile,
  saveProfile,
  onApply,
}: Props) {
  const [profile, setProfile] = useState<LegalProfile>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ ok: boolean; error?: string } | null>(null);
  const [applied, setApplied] = useState(false);

  const set = (key: keyof LegalProfile, value: string | boolean) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setSaved(null);
    setApplied(false);
  };

  const missing = missingProfileFields(profile);
  const html = generateLegalHtml(pageKey, lang, profile);

  const handleSaveProfile = async () => {
    setSaving(true);
    setSaved(null);
    const result = await saveProfile(profile);
    setSaving(false);
    setSaved(result.error ? { ok: false, error: result.error } : { ok: true });
  };

  return (
    <div className="space-y-5 rounded-lg border border-border bg-muted/20 p-4">
      <div className="flex items-start gap-3">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div>
          <p className="text-sm font-semibold">
            Generator — {LEGAL_PAGE_TITLES[pageKey]} ({lang === "de" ? "Deutsch" : "Englisch"})
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Betreiberdaten einmal eintragen, für beide Seiten und beide Sprachen
            wiederverwenden. Das erzeugte HTML landet im Editor darunter und wird erst
            durch „Speichern &amp; Veröffentlichen“ live.
          </p>
        </div>
      </div>

      {WARNINGS[pageKey] ? (
        <p className="flex items-start gap-2 rounded-md border border-amber-400/40 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{WARNINGS[pageKey]}</span>
        </p>
      ) : null}

      {missing.length > 0 ? (
        <p className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Es fehlen noch Pflichtangaben nach § 5 DDG:{" "}
            <strong className="text-foreground">
              {missing
                .map(
                  (key) =>
                    GROUPS.flatMap((group) => group.fields).find((f) => f.key === key)
                      ?.label ?? key,
                )
                .join(", ")}
            </strong>
          </span>
        </p>
      ) : null}

      {GROUPS.map((group) => {
        if (group.only && !group.only.includes(pageKey)) return null;
        const fields = group.fields.filter(
          (field) => !field.only || field.only.includes(pageKey),
        );
        if (fields.length === 0) return null;

        return (
          <div key={group.title} className="space-y-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {group.title}
              </p>
              {group.note ? (
                <p className="text-[11px] text-muted-foreground/80">{group.note}</p>
              ) : null}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {fields.map((field) => (
                <div key={field.key} className={cn("grid gap-1", field.wide && "sm:col-span-2")}>
                  <Label className="text-xs">{field.label}</Label>
                  <Input
                    value={profile[field.key] as string}
                    onChange={(event) => set(field.key, event.target.value)}
                    className="h-9 text-sm"
                  />
                  {field.hint ? (
                    <span className="text-[11px] text-muted-foreground">{field.hint}</span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {pageKey === "datenschutz" ? (
        <div className="space-y-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Verarbeitungen
            </p>
            <p className="text-[11px] text-muted-foreground/80">
              Nur was hier angehakt ist, bekommt einen Abschnitt. Was aus ist, taucht gar
              nicht auf.
            </p>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {PROCESSING_TOGGLES.map((toggle) => (
              <label
                key={toggle.key}
                className="flex cursor-pointer items-start gap-2 rounded-md border border-border/60 bg-background px-3 py-2"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-3.5 w-3.5"
                  checked={profile[toggle.key] as boolean}
                  onChange={(event) => set(toggle.key, event.target.checked)}
                />
                <span>
                  <span className="block text-xs font-medium">{toggle.label}</span>
                  <span className="block text-[11px] text-muted-foreground">{toggle.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {pageKey === "impressum" || pageKey === "agb" ? (
        <div className="grid gap-1">
          <Label className="text-xs">Streitschlichtung</Label>
          <select
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            value={profile.disputeResolution}
            onChange={(event) => set("disputeResolution", event.target.value)}
          >
            {DISPUTE_STANCES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        ) : null}
        {pageKey === "agb" ? (
          <div className="grid gap-1">
            <Label className="text-xs">Kundenkreis</Label>
            <select
              className="h-9 rounded-md border border-input bg-background px-2 text-sm"
              value={profile.customerType}
              onChange={(event) => set("customerType", event.target.value)}
            >
              {CUSTOMER_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-muted-foreground">
              Steuert Widerrufs- und Gerichtsstandsklausel.
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          type="button"
          onClick={() => {
            onApply(html);
            setApplied(true);
          }}
          disabled={profile.operatorName.trim().length === 0}
        >
          <Sparkles className="mr-2 h-4 w-4" />
          In den Editor übernehmen
        </Button>

        <Button type="button" variant="outline" onClick={handleSaveProfile} disabled={saving}>
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Betreiberdaten merken
        </Button>

        {applied ? (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Übernommen — unten noch speichern
          </span>
        ) : null}
        {saved?.ok ? (
          <span className="flex items-center gap-1.5 text-xs text-green-600">
            <CheckCircle2 className="h-3.5 w-3.5" /> Betreiberdaten gespeichert
          </span>
        ) : saved ? (
          <span className="flex items-center gap-1.5 text-xs text-destructive">
            <X className="h-3.5 w-3.5" /> {saved.error}
          </span>
        ) : null}
      </div>

      <details className="rounded-md border border-border/60 bg-background/60">
        <summary className="cursor-pointer px-3 py-2 text-xs text-muted-foreground">
          Erzeugtes HTML ansehen ({html.length} Zeichen)
        </summary>
        <pre className="max-h-64 overflow-auto px-3 pb-3 text-[11px] leading-relaxed">
          {html}
        </pre>
      </details>
    </div>
  );
}
