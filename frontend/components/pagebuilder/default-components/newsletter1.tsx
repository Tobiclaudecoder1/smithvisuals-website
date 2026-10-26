"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import { CheckSquare, CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export type Newsletter1Props = {
  label?: string;
  title?: string;
  titleAccent?: string;
  subtitle?: string;
  points?: string[];
  ctaLabel?: string;
  legalText?: string;
  imageSrc?: string;
  /** Legacy prop — no longer used (kept for registry compatibility) */
  contactKey?: string;
  /** Pre-selected categories (locked — user cannot change) */
  categories?: string[];
  /** If true, user can choose categories */
  allowCategoryChoice?: boolean;
  /** If true, renders the category checkboxes (requires allowCategoryChoice) */
  showCategoryChoice?: boolean;
};

type CategoryOption = {
  id: number;
  key: string;
  name: string;
};

const DEFAULT_POINTS = [
  "Prioritäten dauerhaft stabilisieren durch klare Planung.",
  "Reibungsverluste gezielt reduzieren und Ressourcen besser nutzen.",
  "Maximale Wirkung mit einem klaren methodischen Fundament.",
  "Strategische Wochenrhythmen für nachhaltige Ergebnisse.",
];

export default function Newsletter1({
  label,
  title,
  titleAccent,
  subtitle,
  points = DEFAULT_POINTS,
  ctaLabel,
  legalText,
  imageSrc,
  categories: lockedCategories,
  allowCategoryChoice = false,
  showCategoryChoice = false,
}: Newsletter1Props) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    lockedCategories ?? [],
  );
  const [availableCategories, setAvailableCategories] = useState<CategoryOption[]>([]);
  // null = noch ungeprüft. Client Component, also kein getModuleConfig() —
  // die Modul-Antwort kommt aus dem 404 der öffentlichen Route.
  const [moduleEnabled, setModuleEnabled] = useState<boolean | null>(null);

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modul-Check und Kategorien in einem Request: die Route antwortet mit 404,
  // wenn das Newsletter-Modul aus ist — dann verschwindet der ganze Block.
  useEffect(() => {
    let active = true;
    fetch("/api/public/newsletter/categories")
      .then(async (r) => {
        if (!active) return;
        setModuleEnabled(r.status !== 404);
        if (!r.ok) return;
        const d = await r.json();
        if (active && d.data) setAvailableCategories(d.data);
      })
      .catch((err) => {
        console.error("[newsletter1] loading categories failed", err);
      });
    return () => {
      active = false;
    };
  }, []);

  // No pre-submit "are you subscribed?" probe. It required an
  // unauthenticated endpoint that answered that question about *any* address
  // (targeted lookup + enumeration of the subscriber list). handleSubmit below
  // already surfaces the same state from the subscribe response, for the one
  // address the caller actually submitted.

  function handleEmailChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value);
    setAlreadySubscribed(false);
  }

  function toggleCategory(key: string) {
    if (!allowCategoryChoice) return;
    setSelectedCategories((prev) =>
      prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !email.includes("@")) return;

    setStatus("loading");
    setErrorMsg(null);

    try {
      const res = await fetch("/api/public/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: name || undefined,
          categories: lockedCategories ?? selectedCategories,
          source: "newsletter1",
        }),
      });
      const data = await res.json();

      if (data.ok) {
        setStatus("success");
      } else if (data.alreadySubscribed) {
        setAlreadySubscribed(true);
        setStatus("idle");
      } else {
        setErrorMsg(data.error ?? "Ein Fehler ist aufgetreten.");
        setStatus("error");
      }
    } catch (error) {
      console.error("[newsletter] subscribe request failed", error);
      setErrorMsg("Verbindungsfehler. Bitte erneut versuchen.");
      setStatus("error");
    }
  }

  if (moduleEnabled === false) return null;

  return (
    <InViewLift delayMs={240}>
      <section className="relative overflow-hidden px-4 py-14 md:py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_20%,hsl(var(--primary)/0.12),transparent_35%),radial-gradient(circle_at_78%_75%,hsl(var(--accent)/0.1),transparent_34%)]" />

        <div className="relative mx-auto w-full max-w-6xl">
          <div className="grid gap-6 rounded-2xl border border-border/70 bg-card/40 p-4 backdrop-blur-sm md:grid-cols-2 md:p-6">
            <InViewLift delayMs={270}>
              <article className="order-2 space-y-4 md:order-1">
                {label ? (
                  <span className="inline-flex rounded-sm border border-border bg-background/80 px-3 py-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {label}
                  </span>
                ) : null}

                {(title || titleAccent) ? (
                  <h2 className="text-balance text-4xl font-semibold tracking-tight md:text-6xl">
                    {title}
                    {titleAccent ? (
                      <span className="mt-2 block text-primary">{titleAccent}</span>
                    ) : null}
                  </h2>
                ) : null}

                {subtitle ? (
                  <p className="text-base font-medium text-foreground/90">{subtitle}</p>
                ) : null}

                <ul className="space-y-2">
                  {(Array.isArray(points) ? points : []).map((point, index) => (
                    <li key={point}>
                      <InViewLift delayMs={300 + index * 50}>
                        <div className="flex items-start gap-2.5 text-sm leading-6">
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                          <span>{point}</span>
                        </div>
                      </InViewLift>
                    </li>
                  ))}
                </ul>

                <InViewLift delayMs={480}>
                  {status === "success" ? (
                    <div className="flex items-center gap-3 rounded-xl border border-green-300 bg-green-50 px-4 py-4 text-green-800 dark:border-green-700 dark:bg-green-950 dark:text-green-200">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      <p className="text-sm font-medium">
                        Erfolgreich angemeldet! Du erhältst bald News von uns.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-3 pt-2">
                      <Input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Dein Name (optional)"
                        className="h-12 bg-background/50 text-sm placeholder:text-muted-foreground"
                      />
                      <div className="space-y-1">
                        <Input
                          type="email"
                          value={email}
                          onChange={handleEmailChange}
                          placeholder="Deine E-Mail-Adresse"
                          required
                          className="h-12 border-cyan-400/70 bg-background/50 text-sm placeholder:text-muted-foreground"
                        />
                        {alreadySubscribed && (
                          <p className="text-xs font-medium text-amber-600">
                            Diese E-Mail-Adresse ist bereits eingetragen.
                          </p>
                        )}
                      </div>

                      {showCategoryChoice && allowCategoryChoice && availableCategories.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Interessen auswählen:
                          </p>
                          <div className="flex flex-wrap gap-3">
                            {availableCategories.map((cat) => (
                              <div key={cat.key} className="flex items-center gap-2">
                                <Checkbox
                                  id={`nl1-cat-${cat.key}`}
                                  checked={selectedCategories.includes(cat.key)}
                                  onCheckedChange={() => toggleCategory(cat.key)}
                                />
                                <Label htmlFor={`nl1-cat-${cat.key}`} className="text-sm cursor-pointer">
                                  {cat.name}
                                </Label>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {ctaLabel ? (
                        <Button
                          type="submit"
                          disabled={status === "loading" || alreadySubscribed}
                          className="h-12 w-full text-base font-semibold transition-transform duration-300 hover:-translate-y-0.5"
                        >
                          {status === "loading" ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            ctaLabel
                          )}
                        </Button>
                      ) : null}

                      {errorMsg && (
                        <p className="text-xs text-red-600">{errorMsg}</p>
                      )}

                      {legalText ? (
                        <p className="text-xs leading-5 text-muted-foreground">{legalText}</p>
                      ) : null}
                    </form>
                  )}
                </InViewLift>
              </article>
            </InViewLift>

            {imageSrc ? (
              <InViewLift delayMs={330}>
                <article className="order-1 relative min-h-[280px] overflow-hidden rounded-xl border border-border/70 bg-background/50 transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg md:order-2 md:min-h-[560px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageSrc}
                    alt="Newsletter Guide Vorschau"
                    className="h-full w-full object-cover object-center"
                    loading="lazy"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-transparent to-black/20" />
                  <span className="absolute right-4 top-4 inline-flex rounded-full bg-amber-300 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-black">
                    Gratis Guide
                  </span>
                </article>
              </InViewLift>
            ) : null}
          </div>
        </div>
      </section>
    </InViewLift>
  );
}
