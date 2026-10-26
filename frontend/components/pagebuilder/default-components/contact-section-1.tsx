import ContactFormView1 from "@/components/pagebuilder/default-components/contact-form-view-1";
import type { ContactFormTemplate } from "@/lib/contact/types";
import type { ContactFormView1Theme } from "@/components/pagebuilder/default-components/contact-form-view-1";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import Image from "next/image";

export type ContactSection1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  formKey?: string;
  /** Server-resolved form template — forwarded so the form does not swap on hydration. */
  formTemplate?: ContactFormTemplate | null;
  formTheme?: ContactFormView1Theme;
  formEnableMultiStep?: boolean;
  formFieldsPerStep?: number;
  formMultiStepMinFields?: number;
  /** Optional image shown to the right of the form */
  imageSrc?: string;
  imageAlt?: string;
};

export default function ContactSection1({
  label,
  title,
  subtitle,
  formKey = "landing_contact",
  formTemplate = null,
  formTheme = "sage",
  formEnableMultiStep = true,
  formFieldsPerStep = 8,
  formMultiStepMinFields = 12,
  imageSrc,
  imageAlt = "Kontakt",
}: ContactSection1Props) {
  const hasImage = typeof imageSrc === "string" && imageSrc.length > 0;

  return (
    <InViewLift delayMs={150}>
      <section className="px-4 py-14 md:py-20">
        <div className={hasImage ? "mx-auto w-full max-w-6xl" : "mx-auto w-full max-w-4xl"}>
          {(label || title || subtitle) ? (
            <div className="mb-8 text-center md:mb-10">
              {label ? (
                <p className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
                  {label}
                </p>
              ) : null}
              {title ? (
                <h2 className="mt-4 text-balance text-4xl font-semibold tracking-tight md:text-6xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="mx-auto mt-4 max-w-3xl text-sm text-muted-foreground md:text-xl">
                  {subtitle}
                </p>
              ) : null}
            </div>
          ) : null}

          <div
            className={
              hasImage
                ? "grid items-stretch gap-8 lg:grid-cols-[1fr_auto]"
                : undefined
            }
          >
            <div className="rounded-4xl border border-border bg-card p-4 shadow-sm md:p-6">
              <ContactFormView1
                formKey={formKey}
                template={formTemplate}
                theme={formTheme}
                enableMultiStep={formEnableMultiStep}
                fieldsPerStep={formFieldsPerStep}
                multiStepMinFields={formMultiStepMinFields}
                fallbackTitle="Schreib mir eine Nachricht"
                fallbackDescription="Ich melde mich schnell bei dir zurück."
                cardClassName="border-border bg-transparent shadow-none"
              />
            </div>

            {hasImage ? (
              <InViewLift delayMs={250} className="hidden lg:block">
                <div className="relative h-full w-72 shrink-0 overflow-hidden rounded-2xl border border-border shadow-lg xl:w-80">
                  <Image
                    src={imageSrc}
                    alt={imageAlt}
                    fill
                    sizes="320px"
                    className="object-cover object-top"
                  />
                </div>
              </InViewLift>
            ) : null}
          </div>
        </div>
      </section>
    </InViewLift>
  );
}
