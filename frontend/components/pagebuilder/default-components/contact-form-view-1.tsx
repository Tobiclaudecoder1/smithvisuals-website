"use client";

import ContactForm from "@/components/contact/contact-form";
import type { ContactFormTemplate } from "@/lib/contact/types";
import { cn } from "@/lib/utils";
import { normalizeContactFormKey } from "@/lib/contact/utils";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";

export type ContactFormView1Theme =
  | "sage"
  | "graphite"
  | "ocean"
  | "sunset"
  | "minimal"
  | "hero";

export type ContactFormView1Props = {
  formKey?: string;
  /**
   * Pre-resolved template. A server parent that can await the repository should
   * pass it in: the fetch below only runs in the browser, so without it the
   * server renders FALLBACK_FORM and the visitor watches the form swap fields
   * the moment hydration lands. See app/(default)/contact/page.tsx.
   */
  template?: ContactFormTemplate | null;
  fallbackTitle?: string;
  fallbackDescription?: string;
  theme?: ContactFormView1Theme;
  enableMultiStep?: boolean;
  fieldsPerStep?: number;
  multiStepMinFields?: number;
  cardClassName?: string;
  cardStyle?: CSSProperties;
  className?: string;
};

const FALLBACK_FORM: ContactFormTemplate = {
  id: 0,
  key: "general",
  name: "Schreib mir eine Nachricht",
  description: "Ich melde mich schnell bei dir zurück.",
  submit_label: "Nachricht senden",
  success_message: "Danke! Deine Anfrage wurde erfolgreich gesendet.",
  fields: [
    { key: "vorname", label: "Vorname", type: "text", required: true, placeholder: "Max" },
    { key: "nachname", label: "Nachname", type: "text", required: true, placeholder: "Mustermann" },
    { key: "email", label: "E-Mail", type: "email", required: true, placeholder: "max@beispiel.de" },
    { key: "subject", label: "Betreff", type: "text", required: true, placeholder: "Worum geht es?" },
    { key: "message", label: "Nachricht", type: "textarea", required: true, placeholder: "Deine Nachricht..." },
  ],
  is_active: true,
  sort_order: 0,
  email_settings: null,
};

export default function ContactFormView1({
  formKey = "general",
  template: serverTemplate = null,
  fallbackTitle = "Schreib mir eine Nachricht",
  fallbackDescription = "Ich melde mich schnell bei dir zurück.",
  theme = "sage",
  enableMultiStep = true,
  fieldsPerStep = 8,
  multiStepMinFields = 12,
  cardClassName,
  cardStyle,
  className,
}: ContactFormView1Props) {
  const normalizedKey = normalizeContactFormKey(formKey || "general");
  const [template, setTemplate] = useState<ContactFormTemplate | null>(serverTemplate);

  useEffect(() => {
    if (serverTemplate) return; // already resolved on the server, nothing to fetch
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch(
          `/api/public/contact/forms?key=${encodeURIComponent(normalizedKey)}`,
          { cache: "no-store" },
        );
        const payload = (await response.json()) as { ok?: boolean; data?: ContactFormTemplate };
        if (!cancelled && response.ok && payload.ok && payload.data) {
          setTemplate(payload.data);
          return;
        }
      } catch (error) {
        console.error("[contact-form] loading form template failed, using fallback", error);
        // fallback below
      }

      if (!cancelled) {
        setTemplate(FALLBACK_FORM);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [normalizedKey, serverTemplate]);

  const resolved = useMemo(() => template ?? FALLBACK_FORM, [template]);
  // Callers without a server-resolved template (client-only parents, page-builder
  // preview) still fetch. Show a placeholder card rather than FALLBACK_FORM until
  // it lands — a skeleton turning into the form is honest, a form silently
  // exchanging its fields is not.
  const isLoading = template === null;
  const themed = useMemo(() => {
    if (theme === "hero") {
      return {
        wrapper: "rounded-2xl",
        card:
          "border-white/18 bg-white/8 text-white shadow-[0_12px_40px_rgba(0,0,0,0.24)] backdrop-blur-2xl [&_input]:bg-white/8 [&_input]:border-white/25 [&_input]:text-white [&_input::placeholder]:text-white/50 [&_textarea]:bg-white/8 [&_textarea]:border-white/25 [&_textarea]:text-white [&_textarea::placeholder]:text-white/50 [&_select]:bg-white/8 [&_select]:border-white/25 [&_select]:text-white",
        title: "text-xl md:text-2xl text-white",
        description: "text-sm text-white/80",
        form: "space-y-4",
        fieldsWrapper: "grid gap-3 md:grid-cols-2",
        actions: "justify-end pt-1",
        submit:
          "bg-linear-to-r from-red-500 via-orange-500 to-red-500 text-white hover:from-red-400 hover:via-orange-400 hover:to-red-400",
        cardStyle: { backgroundColor: "transparent", backgroundImage: "none" } as const,
      };
    }

    if (theme === "graphite") {
      return {
        wrapper: "rounded-2xl",
        card: "border-border/70 bg-card/95",
        title: "text-[1.7rem] md:text-3xl",
        description: "max-w-2xl text-sm",
        form: "space-y-4",
        fieldsWrapper: "grid gap-3 md:grid-cols-2",
        actions: "justify-between pt-1",
        submit: "bg-primary text-primary-foreground hover:bg-primary/90",
        cardStyle: undefined,
      };
    }

    if (theme === "ocean") {
      return {
        wrapper: "rounded-2xl",
        card: "border-border/70 bg-card/95",
        title: "text-[1.9rem] md:text-[2.2rem] leading-tight",
        description: "max-w-3xl text-sm md:text-base",
        form: "space-y-6",
        fieldsWrapper: "grid gap-4 md:grid-cols-2",
        actions: "justify-end",
        submit: "bg-primary text-primary-foreground hover:bg-primary/90",
        cardStyle: undefined,
      };
    }

    if (theme === "sunset") {
      return {
        wrapper: "rounded-2xl",
        card: "border-border/70 bg-card",
        title: "text-2xl md:text-4xl",
        description: "text-sm md:text-base",
        form: "space-y-5",
        fieldsWrapper: "grid gap-4 md:grid-cols-2",
        actions: "justify-between",
        submit: "bg-primary text-primary-foreground hover:bg-primary/90",
        cardStyle: undefined,
      };
    }

    if (theme === "minimal") {
      return {
        wrapper: "rounded-2xl",
        card: "border-border/60 bg-card",
        title: "text-xl md:text-2xl",
        description: "text-sm text-muted-foreground",
        form: "space-y-4",
        fieldsWrapper: "grid gap-3",
        actions: "justify-end pt-1",
        submit: "bg-primary text-primary-foreground hover:bg-primary/90",
        cardStyle: undefined,
      };
    }

    return {
      wrapper: "rounded-2xl",
      card: "border-border/70 bg-card/95",
      title: "text-2xl md:text-3xl",
      description: "max-w-2xl text-sm md:text-base",
      form: "space-y-5",
      fieldsWrapper: "grid gap-4 md:grid-cols-2",
      actions: "justify-between",
      submit: "bg-primary text-primary-foreground hover:bg-primary/90",
      cardStyle: undefined,
    };
  }, [theme]);

  if (isLoading) {
    return (
      <div className={cn(themed.wrapper, className)}>
        <div
          aria-busy
          className={cn(
            "animate-pulse space-y-4 rounded-2xl border p-6",
            themed.card,
            cardClassName,
          )}
          style={cardStyle ?? themed.cardStyle}
        >
          <div className="h-6 w-2/3 rounded bg-current opacity-10" />
          <div className="h-4 w-full rounded bg-current opacity-10" />
          <div className={themed.fieldsWrapper}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded bg-current opacity-10" />
            ))}
          </div>
          <div className="h-24 rounded bg-current opacity-10" />
          <span className="sr-only">Formular wird geladen …</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(themed.wrapper, className)}>
      <ContactForm
        formKey={resolved.key}
        formTitle={resolved.name || fallbackTitle}
        formDescription={resolved.description || fallbackDescription}
        submitLabel={resolved.submit_label}
        fields={resolved.fields}
        isAuthenticated={false}
        showAuthHint={false}
        cardClassName={cn(themed.card, cardClassName)}
        cardStyle={cardStyle ?? themed.cardStyle}
        titleClassName={themed.title}
        descriptionClassName={themed.description}
        formClassName={themed.form}
        fieldsWrapperClassName={themed.fieldsWrapper}
        actionsClassName={themed.actions}
        submitButtonClassName={themed.submit}
        enableMultiStep={enableMultiStep}
        fieldsPerStep={fieldsPerStep}
        multiStepMinFields={multiStepMinFields}
      />
    </div>
  );
}
