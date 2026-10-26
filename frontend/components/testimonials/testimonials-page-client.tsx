"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Star,
  Quote,
  Loader2,
  CheckCircle2,
  Send,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type Testimonial = {
  id: string;
  name: string;
  role: string | null;
  company: string | null;
  avatar_url: string | null;
  content: string;
  rating: number | null;
  source: string | null;
};

type Review = {
  id: string;
  name: string;
  title: string | null;
  content: string;
  rating: number;
  created_at: string;
};

function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={i <= rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/30"}
          style={{ width: size, height: size }}
        />
      ))}
    </div>
  );
}

export default function TestimonialsPageClient() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  // Review form
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formRating, setFormRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ ok: boolean; error?: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [tRes, rRes] = await Promise.all([
        fetch("/api/public/testimonials"),
        fetch("/api/public/reviews"),
      ]);
      if (tRes.ok) {
        const tj = await tRes.json();
        setTestimonials(tj.data ?? []);
      }
      if (rRes.ok) {
        const rj = await rRes.json();
        setReviews(rj.data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim() || !formContent.trim()) return;

    setSubmitting(true);
    setSubmitResult(null);

    try {
      const res = await fetch("/api/public/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          email: formEmail.trim() || null,
          title: formTitle.trim() || null,
          content: formContent.trim(),
          rating: formRating,
          target_type: "general",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitResult({ ok: false, error: json.error ?? "Fehler" });
      } else {
        setSubmitResult({ ok: true });
        setFormName("");
        setFormEmail("");
        setFormTitle("");
        setFormContent("");
        setFormRating(5);
      }
    } catch (error) {
      console.error("[testimonials] submit failed", error);
      setSubmitResult({ ok: false, error: "Netzwerkfehler" });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6 md:py-16">
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6 md:py-16">
      {/* Header */}
      <section className="mb-12 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">Kundenstimmen</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
          Testimonials & Rezensionen
        </h1>
        <p className="mt-3 text-muted-foreground">
          Was unsere Kunden sagen.
        </p>
      </section>

      {/* Testimonials Grid */}
      {testimonials.length > 0 && (
        <section className="mb-16">
          <h2 className="mb-6 text-xl font-semibold">Kundenstimmen</h2>
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
            {testimonials.map((t) => (
              <article
                key={t.id}
                className="mb-5 break-inside-avoid rounded-2xl border border-border/70 bg-card p-5"
              >
                <Quote className="mb-3 h-6 w-6 text-primary/40" />
                <p className="text-sm leading-relaxed text-foreground/90">{t.content}</p>
                {t.rating !== null && (
                  <div className="mt-3">
                    <Stars rating={t.rating} size={14} />
                  </div>
                )}
                <div className="mt-4 flex items-center gap-3 border-t border-border/50 pt-3">
                  {t.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.avatar_url}
                      alt={t.name}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium">{t.name}</p>
                    {(t.role || t.company) && (
                      <p className="text-xs text-muted-foreground">
                        {[t.role, t.company].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  {t.source && (
                    <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                      {t.source}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Reviews Section */}
      {reviews.length > 0 && (
        <section className="mb-16">
          <h2 className="mb-6 text-xl font-semibold">Rezensionen</h2>
          <div className="space-y-4">
            {reviews.map((r) => (
              <article
                key={r.id}
                className="rounded-2xl border border-border/70 bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Stars rating={r.rating} size={14} />
                    {r.title && (
                      <h3 className="mt-2 font-semibold">{r.title}</h3>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("de-DE")}
                  </span>
                </div>
                <p className="mt-2 text-sm text-foreground/90 leading-relaxed">{r.content}</p>
                <p className="mt-3 text-xs font-medium text-muted-foreground">— {r.name}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Review Form */}
      <section className="rounded-3xl border border-border/70 bg-card/70 p-6 md:p-8">
        <h2 className="text-xl font-semibold">Bewertung abgeben</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Teile deine Erfahrung — deine Bewertung wird nach Prüfung veröffentlicht.
        </p>

        {submitResult?.ok ? (
          <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
            <p className="font-medium text-emerald-700 dark:text-emerald-300">
              Vielen Dank für deine Bewertung!
            </p>
            <p className="mt-1 text-sm text-emerald-600/80 dark:text-emerald-400/80">
              Deine Rezension wird nach Prüfung veröffentlicht.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Star Rating */}
            <div className="space-y-1.5">
              <Label className="text-sm">Bewertung</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onMouseEnter={() => setHoverRating(i)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setFormRating(i)}
                    className="transition-transform hover:scale-110"
                  >
                    <Star
                      className={
                        i <= (hoverRating || formRating)
                          ? "h-7 w-7 fill-amber-400 text-amber-400"
                          : "h-7 w-7 text-muted-foreground/30"
                      }
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-sm">Name *</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Dein Name"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">E-Mail (optional)</Label>
                <Input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="deine@email.de"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm">Titel (optional)</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Kurze Zusammenfassung"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm">Deine Bewertung *</Label>
              <Textarea
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder="Beschreibe deine Erfahrung..."
                rows={4}
                required
              />
            </div>

            {submitResult?.error && (
              <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                {submitResult.error}
              </p>
            )}

            <Button type="submit" disabled={submitting} size="lg">
              {submitting ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-1.5 h-4 w-4" />
              )}
              Bewertung absenden
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
