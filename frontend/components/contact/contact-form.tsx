/* eslint-disable @next/next/no-img-element */

"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ContactFieldDefinition } from "@/lib/contact/types";
import { cn } from "@/lib/utils";
import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";

type ContactFormProps = {
  formKey: string;
  formTitle: string;
  formDescription: string | null;
  submitLabel: string;
  fields: ContactFieldDefinition[];
  isAuthenticated: boolean;
  showAuthHint?: boolean;
  /** false → Erfolgsmeldung ohne Links ins Kundenkonto (Seiten ohne Login). */
  showAccountLinks?: boolean;
  cardClassName?: string;
  submitButtonClassName?: string;
  cardStyle?: React.CSSProperties;
  titleClassName?: string;
  descriptionClassName?: string;
  formClassName?: string;
  fieldsWrapperClassName?: string;
  actionsClassName?: string;
  enableMultiStep?: boolean;
  multiStepMinFields?: number;
  fieldsPerStep?: number;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Returns true when field is a 1-5 scale select (legacy shorthand) */
function isScaleOneToFive(field: ContactFieldDefinition): boolean {
  if (field.type !== "select" || !field.options || field.options.length !== 5) return false;
  const normalized = field.options.map((o) => o.trim()).sort();
  return normalized.join("|") === "1|2|3|4|5";
}

/**
 * Split fields into steps.
 * If explicit `step_break` markers exist → use them.
 * Otherwise → auto-chunk by fieldsPerStep (existing behaviour).
 */
function buildSteps(
  fields: ContactFieldDefinition[],
  enableMultiStep: boolean,
  multiStepMinFields: number,
  fieldsPerStep: number,
): { chunks: ContactFieldDefinition[][]; titles: string[] } {
  const realFields = fields.filter((f) => f.type !== "step_break" && f.type !== "label");
  const breakMarkers = fields.filter((f) => f.type === "step_break");

  // Explicit step-break markers
  if (enableMultiStep && breakMarkers.length > 0) {
    const chunks: ContactFieldDefinition[][] = [];
    const titles: string[] = [];
    let current: ContactFieldDefinition[] = [];
    let currentTitle = "";

    for (const field of fields) {
      if (field.type === "step_break") {
        if (current.length > 0) {
          chunks.push(current);
          titles.push(currentTitle);
        }
        current = [];
        currentTitle = field.label ?? "";
      } else {
        current.push(field);
      }
    }
    if (current.length > 0) {
      chunks.push(current);
      titles.push(currentTitle);
    }
    return { chunks, titles };
  }

  // Auto-chunk (legacy behaviour)
  const safeMin = Math.max(2, Math.trunc(multiStepMinFields));
  const safePerStep = Math.max(1, Math.trunc(fieldsPerStep));
  const useMulti = enableMultiStep && realFields.length >= safeMin;

  if (!useMulti) return { chunks: [realFields], titles: [""] };

  const chunks: ContactFieldDefinition[][] = [];
  for (let start = 0; start < realFields.length; start += safePerStep) {
    chunks.push(realFields.slice(start, start + safePerStep));
  }
  return { chunks, titles: chunks.map(() => "") };
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Math CAPTCHA helpers
// ---------------------------------------------------------------------------

type CaptchaState = { a: number; b: number; answer: number };

function makeCaptcha(a: number, b: number): CaptchaState {
  return { a, b, answer: a + b };
}

function generateCaptcha(): CaptchaState {
  return makeCaptcha(Math.floor(Math.random() * 10), Math.floor(Math.random() * 10));
}

/**
 * First question of a render, derived from React's `useId()`. That id is the
 * one piece of per-instance entropy that is identical on the server and during
 * hydration, so the server can print the real question instead of a
 * "wird geladen…" placeholder that visibly swaps a moment later.
 *
 * This CAPTCHA is only ever checked in the browser (see the submit
 * handler) — a speed bump against dumb form bots, not a security control. A
 * seed a scraper could predict is therefore no weaker than the random one it
 * replaces. Move the check server-side before treating it as one.
 */
function captchaFromSeed(seed: string): CaptchaState {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return makeCaptcha(h % 10, Math.floor(h / 10) % 10);
}

export default function ContactForm({
  formKey,
  formTitle,
  formDescription,
  submitLabel,
  fields,
  isAuthenticated,
  showAuthHint = true,
  showAccountLinks = true,
  cardClassName,
  submitButtonClassName,
  cardStyle,
  titleClassName,
  descriptionClassName,
  formClassName,
  fieldsWrapperClassName,
  actionsClassName,
  enableMultiStep = true,
  multiStepMinFields = 12,
  fieldsPerStep = 8,
}: ContactFormProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [uploadingFields, setUploadingFields] = useState<Record<string, boolean>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [uploadNames, setUploadNames] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [successRequestId, setSuccessRequestId] = useState<string | null>(null);
  // Guest submissions only: the one-time link that binds this ticket to an
  // account later. Never persisted client-side — if the user loses it and no
  // confirmation mail went out, the ticket stays guest-only by design.
  const [successClaimUrl, setSuccessClaimUrl] = useState<string | null>(null);

  // Math CAPTCHA — seeded from useId() so server and client agree, then
  // regenerated randomly after a wrong answer.
  const captchaSeed = useId();
  const [captcha, setCaptcha] = useState<CaptchaState>(() => captchaFromSeed(captchaSeed));
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState<string | null>(null);

  const { chunks: fieldChunks, titles: stepTitles } = useMemo(
    () => buildSteps(fields, enableMultiStep, multiStepMinFields, fieldsPerStep),
    [fields, enableMultiStep, multiStepMinFields, fieldsPerStep],
  );

  const totalSteps = fieldChunks.length;
  const useMultiStep = totalSteps > 1;
  const activeFields = fieldChunks[Math.min(stepIndex, totalSteps - 1)] ?? [];
  const isLastStep = stepIndex >= totalSteps - 1;
  const activeTitle = stepTitles[Math.min(stepIndex, totalSteps - 1)] ?? "";

  useEffect(() => {
    if (stepIndex <= totalSteps - 1) return;
    setStepIndex(Math.max(0, totalSteps - 1));
  }, [stepIndex, totalSteps]);

  const onChange = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setError(null);
  };

  const removeImage = (key: string) => {
    setValues((prev) => ({ ...prev, [key]: "" }));
    setUploadNames((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const uploadImageForField = async (field: ContactFieldDefinition, file: File) => {
    setUploadingFields((prev) => ({ ...prev, [field.key]: true }));
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[field.key];
      return next;
    });
    setError(null);

    try {
      const body = new FormData();
      body.set("file", file);
      body.set("formKey", formKey);
      body.set("fieldKey", field.key);

      const response = await fetch("/api/public/contact/upload", {
        method: "POST",
        body,
      });

      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
        publicUrl?: string;
      };

      if (!response.ok || !result.ok || !result.publicUrl) {
        throw new Error(result.error ?? "Bild konnte nicht hochgeladen werden.");
      }

      setValues((prev) => ({ ...prev, [field.key]: result.publicUrl ?? "" }));
      setUploadNames((prev) => ({ ...prev, [field.key]: file.name }));
    } catch (uploadError) {
      setUploadErrors((prev) => ({
        ...prev,
        [field.key]:
          uploadError instanceof Error
            ? uploadError.message
            : "Bild konnte nicht hochgeladen werden.",
      }));
    } finally {
      setUploadingFields((prev) => ({ ...prev, [field.key]: false }));
    }
  };

  const validateFieldSet = (fieldSet: ContactFieldDefinition[]) => {
    for (const field of fieldSet) {
      if (!field.required) continue;
      const value = (values[field.key] ?? "").trim();
      if (!value || value === "false") {
        return `Feld "${field.label}" ist erforderlich.`;
      }
    }
    return null;
  };

  const goToNextStep = () => {
    const validationError = validateFieldSet(activeFields);
    if (validationError) {
      setError(validationError);
      return;
    }
    setStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (useMultiStep && !isLastStep) {
      goToNextStep();
      return;
    }

    const allRealFields = fields.filter((f) => f.type !== "step_break" && f.type !== "label");
    const validationError = validateFieldSet(allRealFields);
    if (validationError) {
      setError(validationError);
      return;
    }

    const hasUploadInProgress = Object.values(uploadingFields).some(Boolean);
    if (hasUploadInProgress) {
      setError("Bitte warte, bis alle Bilder fertig hochgeladen wurden.");
      return;
    }

    // CAPTCHA validation
    const userAnswer = parseInt(captchaInput, 10);
    if (isNaN(userAnswer) || userAnswer !== captcha.answer) {
      setCaptchaError("Falsche Antwort. Bitte erneut versuchen.");
      setCaptcha(generateCaptcha());
      setCaptchaInput("");
      return;
    }
    setCaptchaError(null);

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/public/contact/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: formKey, values }),
      });

      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
        requestId?: string;
        claimUrl?: string | null;
      };

      if (!response.ok || !result.ok || !result.requestId) {
        throw new Error(result.error ?? "Anfrage konnte nicht gesendet werden.");
      }

      setSuccessRequestId(result.requestId);
      setSuccessClaimUrl(result.claimUrl ?? null);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Anfrage konnte nicht gesendet werden.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successRequestId) {
    return (
      <Card
        className={cn(
          "border-border/70",
          cardStyle ? "bg-transparent" : "bg-card/80",
          cardClassName,
        )}
        style={cardStyle}
      >
        <CardContent className="py-10 text-center space-y-4" role="status" aria-live="polite">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
            <svg aria-hidden className="h-7 w-7 text-emerald-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold">Erfolgreich gesendet!</h3>
          <p className="text-sm text-muted-foreground">
            Deine Nachricht wurde erfolgreich übermittelt. Ich melde mich schnellstmöglich bei dir.
          </p>
          <p className="text-xs text-muted-foreground">
            Nachrichten-ID: <span className="font-mono">{successRequestId}</span>
          </p>
          {showAccountLinks && successClaimUrl ? (
            <p className="mx-auto max-w-md rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-left text-xs text-foreground/80">
              Diesen Link speichern: damit ordnest du die Anfrage nach dem
              Registrieren oder Anmelden (mit derselben E-Mail-Adresse) deinem
              Konto zu und siehst dort alle Antworten.
            </p>
          ) : null}
          {showAccountLinks ? (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={successClaimUrl ?? "/my-profile"}
              className="inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {successClaimUrl ? "Anfrage meinem Konto zuordnen" : "Nachricht ansehen"}
            </Link>
            <Link
              href="/my-profile"
              className="inline-flex rounded-md border border-border px-4 py-2 text-sm hover:bg-accent"
            >
              Meine Nachrichten
            </Link>
          </div>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "border-border/70",
        cardStyle ? "bg-transparent" : "bg-card/80",
        cardClassName,
      )}
      style={cardStyle}
    >
      <CardHeader>
        <CardTitle className={cn("text-2xl", titleClassName)}>{formTitle}</CardTitle>
        <CardDescription className={cn(descriptionClassName)}>
          {formDescription ?? "Schick uns deine Anfrage."}
        </CardDescription>
        {!isAuthenticated && showAuthHint ? (
          <p className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-foreground/80">
            Tipp: Eingeloggt kannst du den kompletten Verlauf und Antworten direkt unter
            deiner Nachrichten-ID verfolgen.
          </p>
        ) : null}
      </CardHeader>

      <CardContent>
        <form className={cn("space-y-5", formClassName)} onSubmit={onSubmit}>
          {/* Multi-step indicator */}
          {useMultiStep && (
            <div
              className="space-y-1"
              role="group"
              aria-label={`Schritt ${stepIndex + 1} von ${totalSteps}`}
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground" aria-live="polite">
                <span>
                  {activeTitle || `Schritt ${stepIndex + 1} von ${totalSteps}`}
                </span>
                <span>
                  {stepIndex + 1}/{totalSteps}
                </span>
              </div>
              <div className="flex gap-1" aria-hidden>
                {fieldChunks.map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors",
                      i <= stepIndex ? "bg-primary" : "bg-border",
                    )}
                  />
                ))}
              </div>
            </div>
          )}

          <div className={cn("grid gap-4", fieldsWrapperClassName)}>
            {activeFields.map((field) => {
              const value = values[field.key] ?? "";
              const isWide =
                field.type === "textarea" ||
                field.type === "image" ||
                field.type === "radio" ||
                field.type === "checkbox";
              const fieldLayoutClass = isWide ? "md:col-span-2" : "";

              // ---- label (info text, no input) ----
              if (field.type === "label") {
                return (
                  <div key={field.key} className="md:col-span-2">
                    <p className="text-sm font-medium text-foreground">{field.label}</p>
                    {field.helpText && <p className="mt-1 text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- textarea ----
              if (field.type === "textarea") {
                return (
                  <div key={field.key} className={cn("grid gap-2", fieldLayoutClass)}>
                    <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                    <textarea
                      id={field.key}
                      value={value}
                      required={field.required}
                      aria-required={field.required || undefined}
                      aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                      placeholder={field.placeholder}
                      className="min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                      onChange={(e) => onChange(field.key, e.target.value)}
                    />
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- range (native + legacy 1-5 select) ----
              if (field.type === "range" || isScaleOneToFive(field)) {
                const min = field.min ?? 1;
                const max = field.max ?? (field.type === "range" ? 10 : 5);
                const step = field.step ?? 1;
                const numValue = value ? Number(value) : Math.round((min + max) / 2);
                return (
                  <div key={field.key} className={cn("grid gap-2 md:col-span-2", fieldLayoutClass)}>
                    <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                    <div className="rounded-md border border-input bg-background/60 px-4 py-3">
                      <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                        <span>{min}</span>
                        <span className="font-semibold text-foreground text-sm">{value || numValue}</span>
                        <span>{max}</span>
                      </div>
                      <input
                        id={field.key}
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={value || numValue}
                        aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                        className="h-2 w-full cursor-pointer accent-primary"
                        onChange={(e) => onChange(field.key, e.target.value)}
                      />
                    </div>
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- select (dropdown) ----
              if (field.type === "select") {
                return (
                  <div key={field.key} className={cn("grid gap-2", fieldLayoutClass)}>
                    <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                    <select
                      id={field.key}
                      value={value}
                      required={field.required}
                      aria-required={field.required || undefined}
                      aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                      className="h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                      onChange={(e) => onChange(field.key, e.target.value)}
                    >
                      <option value="">Bitte wählen</option>
                      {(field.options ?? []).map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- radio ----
              if (field.type === "radio") {
                return (
                  <fieldset
                    key={field.key}
                    className={cn("grid gap-2", fieldLayoutClass)}
                    aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                  >
                    <legend className="text-sm font-medium">
                      {field.label}
                      {field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {(field.options ?? []).map((option) => (
                        <label
                          key={option}
                          className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors",
                            value === option
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border hover:border-border/60 hover:bg-muted/30",
                          )}
                        >
                          <input
                            type="radio"
                            name={field.key}
                            value={option}
                            checked={value === option}
                            required={field.required && !value}
                            onChange={() => onChange(field.key, option)}
                            className="sr-only"
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </fieldset>
                );
              }

              // ---- checkbox (single yes/no) ----
              if (field.type === "checkbox") {
                return (
                  <div key={field.key} className={cn("grid gap-2 md:col-span-2", fieldLayoutClass)}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:bg-muted/30 transition-colors">
                      <input
                        type="checkbox"
                        id={field.key}
                        checked={value === "true"}
                        required={field.required && value !== "true"}
                        aria-required={field.required || undefined}
                        aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                        onChange={(e) => onChange(field.key, e.target.checked ? "true" : "false")}
                        className="mt-0.5 rounded"
                      />
                      <span className="text-sm">
                        {field.label}
                        {field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}
                      </span>
                    </label>
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- date ----
              if (field.type === "date") {
                return (
                  <div key={field.key} className={cn("grid gap-2", fieldLayoutClass)}>
                    <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                    <Input
                      id={field.key}
                      type="date"
                      value={value}
                      required={field.required}
                      aria-required={field.required || undefined}
                      aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                      onChange={(e) => onChange(field.key, e.target.value)}
                    />
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- phone ----
              if (field.type === "phone") {
                return (
                  <div key={field.key} className={cn("grid gap-2", fieldLayoutClass)}>
                    <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                    <Input
                      id={field.key}
                      type="tel"
                      autoComplete="tel"
                      value={value}
                      required={field.required}
                      aria-required={field.required || undefined}
                      aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                      placeholder={field.placeholder ?? "+49 123 456789"}
                      onChange={(e) => onChange(field.key, e.target.value)}
                    />
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- number ----
              if (field.type === "number") {
                return (
                  <div key={field.key} className={cn("grid gap-2", fieldLayoutClass)}>
                    <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                    <Input
                      id={field.key}
                      type="number"
                      value={value}
                      required={field.required}
                      aria-required={field.required || undefined}
                      aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                      placeholder={field.placeholder}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      onChange={(e) => onChange(field.key, e.target.value)}
                    />
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- image upload ----
              if (field.type === "image") {
                const isUploading = uploadingFields[field.key] === true;
                const uploadError = uploadErrors[field.key];
                return (
                  <div key={field.key} className={cn("grid gap-2", fieldLayoutClass)}>
                    <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                    <input
                      id={field.key}
                      type="file"
                      accept="image/*"
                      required={field.required && !value}
                      aria-required={field.required || undefined}
                      aria-invalid={!!uploadError}
                      aria-describedby={cn(
                        uploadError ? `${field.key}-error` : undefined,
                        field.helpText ? `${field.key}-help` : undefined,
                      ) || undefined}
                      className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-2"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        if (!file) return;
                        void uploadImageForField(field, file);
                        e.currentTarget.value = "";
                      }}
                    />
                    {isUploading && <p className="text-xs text-muted-foreground">Bild wird hochgeladen...</p>}
                    {uploadError && (
                      <p id={`${field.key}-error`} role="alert" aria-live="polite" className="text-xs text-red-400">
                        {uploadError}
                      </p>
                    )}
                    {value && (
                      <div className="rounded-md border border-border/70 bg-background/40 p-2">
                        <img
                          src={value}
                          alt={uploadNames[field.key] ?? field.label}
                          className="mb-2 h-40 w-full rounded object-cover"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="truncate text-xs text-muted-foreground">
                            {uploadNames[field.key] ?? value}
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8 px-2 text-xs"
                            onClick={() => removeImage(field.key)}
                          >
                            Entfernen
                          </Button>
                        </div>
                      </div>
                    )}
                    {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>
                );
              }

              // ---- text / email (default) ----
              return (
                <div key={field.key} className={cn("grid gap-2", fieldLayoutClass)}>
                  <Label htmlFor={field.key}>{field.label}{field.required && <span aria-hidden className="ml-0.5 text-red-500">*</span>}</Label>
                  <Input
                    id={field.key}
                    type={field.type === "email" ? "email" : "text"}
                    autoComplete={field.type === "email" ? "email" : undefined}
                    value={value}
                    required={field.required}
                    aria-required={field.required || undefined}
                    aria-describedby={field.helpText ? `${field.key}-help` : undefined}
                    placeholder={field.placeholder}
                    onChange={(e) => onChange(field.key, e.target.value)}
                  />
                  {field.helpText && <p id={`${field.key}-help`} className="text-xs text-muted-foreground">{field.helpText}</p>}
                </div>
              );
            })}
          </div>

          {error && (
            <p role="alert" aria-live="polite" aria-atomic="true" className="text-sm text-red-400">
              {error}
            </p>
          )}

          {/* Math CAPTCHA — shown on last step only */}
          {isLastStep && (
            <div className="rounded-lg border border-border/60 bg-muted/30 px-4 py-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Sicherheitscheck
              </p>
              <label className="block text-sm font-medium" htmlFor="captcha-input">
                {`Was ist ${captcha.a} + ${captcha.b}?`}
                <span aria-hidden className="ml-0.5 text-red-500">*</span>
              </label>
              <input
                id="captcha-input"
                type="number"
                inputMode="numeric"
                value={captchaInput}
                required
                aria-required
                aria-invalid={!!captchaError}
                aria-describedby={captchaError ? "captcha-error" : undefined}
                onChange={(e) => {
                  setCaptchaInput(e.target.value);
                  setCaptchaError(null);
                }}
                placeholder="Ergebnis eingeben"
                className="h-10 w-32 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                autoComplete="off"
              />
              {captchaError && (
                <p id="captcha-error" role="alert" aria-live="polite" className="text-xs text-red-400">
                  {captchaError}
                </p>
              )}
            </div>
          )}

          <div className={cn("flex flex-wrap gap-2", actionsClassName)}>
            {useMultiStep && stepIndex > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="h-12 rounded-full px-8 text-sm font-semibold"
              >
                Zurück
              </Button>
            )}
            {useMultiStep && !isLastStep ? (
              <Button
                type="button"
                onClick={goToNextStep}
                className="group h-12 rounded-full px-8 text-sm font-semibold shadow-md transition-shadow duration-200 hover:shadow-xl active:scale-[0.98]"
              >
                Weiter
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  "group h-12 w-full rounded-full px-8 text-sm font-semibold shadow-md transition-shadow duration-200 hover:shadow-xl active:scale-[0.98] sm:w-auto",
                  submitButtonClassName,
                )}
              >
                {isSubmitting ? "Sende Anfrage..." : submitLabel}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
