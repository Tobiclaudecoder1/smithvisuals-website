import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/site/motion";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import ContactForm from "@/components/contact/contact-form";
import { ArrowIcon } from "@/components/smith/chat/chat-icons";
import { Container, PageHero } from "@/components/smith/ui";
import { getContactFormByKey } from "@/lib/contact/repository";
import { normalizeContactFormKey } from "@/lib/contact/utils";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { KONTAKT_DEFAULTS } from "@/lib/site/kontakt-content";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";

// Kleine Feldbeschriftung (Kanal, Einsatzgebiet, Studio), eine Definition für alle.
const LABEL = "block text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-sv-dim";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/kontakt");
  return buildMetadata(seo, {
    route: "/kontakt",
    keywords: ["Kontakt", "Anfrage", "Erstgespräch", "Videograf buchen", "Fotograf buchen"],
    fallback: {
      title: "Kontakt",
      description: "Projekt anfragen: kostenloses Erstgespräch per Formular, WhatsApp, Telefon oder E-Mail.",
    },
  });
}

export default async function KontaktPage({ searchParams }: { searchParams: Promise<{ paket?: string }> }) {
  const [{ props }, { paket }] = await Promise.all([getPageDefaults("kontakt"), searchParams]);
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(KONTAKT_DEFAULTS, pageProps);
  const s = c.studio;
  // Vorlage serverseitig auflösen — sonst rendert der Server die eingebauten
  // Ersatzfelder und das Formular springt beim Hydrieren um.
  const template = await getContactFormByKey(normalizeContactFormKey(c.form.formKey || "general"));
  const requestedPackage = typeof paket === "string" ? paket.slice(0, 40) : "";

  const channels = [
    { label: "WhatsApp", value: "Nachricht schreiben", href: s.whatsappHref },
    { label: "Telefon", value: s.phone, href: s.phoneHref },
    { label: "E-Mail", value: s.email, href: `mailto:${s.email}` },
    { label: "Instagram", value: s.instagramHandle, href: s.instagramHref },
  ].filter((ch) => ch.href.trim() && ch.value.trim());

  const sections: Record<string, React.ReactNode> = {
    hero: <PageHero title={c.hero.title} lead={c.hero.lead} />,
    form: (
      <section className="py-16 sm:py-24">
        <Container className="grid gap-16 lg:grid-cols-[1fr_1.35fr] lg:gap-24">
          <Reveal>
            <h2 className="text-6xl text-sv-paper">{c.direct.title}</h2>
            {c.direct.text.trim() ? <p className="mt-4 text-sv-dim">{c.direct.text}</p> : null}
            <ul className="mt-10 border-t border-sv-line">
              {channels.map((ch) => (
                <li key={ch.label} className="border-b border-sv-line">
                  <a
                    href={ch.href}
                    target={ch.href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-6 py-6"
                  >
                    <span>
                      <span className={LABEL}>{ch.label}</span>
                      <span className="mt-1 block text-xl text-sv-paper transition-colors group-hover:text-sv-red-bright sm:text-2xl">{ch.value}</span>
                    </span>
                    <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sv-line text-sv-paper transition-[background-color,border-color] duration-300 group-hover:border-sv-red group-hover:bg-sv-red">
                      <ArrowIcon className="size-5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-12 grid gap-8 sm:grid-cols-2">
              <div>
                <p className={LABEL}>{c.hours.title}</p>
                <p className="mt-3 text-sm leading-relaxed text-sv-paper/75">{c.hours.text}</p>
              </div>
              <address className="not-italic">
                <p className={LABEL}>Studio</p>
                <p className="mt-3 text-sm leading-relaxed text-sv-paper/75">
                  {s.name} · {s.owner}
                  <br />
                  {s.street}
                  <br />
                  {s.city}
                </p>
              </address>
            </div>
          </Reveal>

          <Reveal delay={100} className="border border-sv-line bg-[#0b0c0f] p-6 sm:p-10">
            {requestedPackage ? (
              <p className="mb-8 border-b border-sv-line pb-6 text-sm text-sv-paper/80">
                Du fragst zum Paket <strong className="font-semibold text-sv-paper">{requestedPackage}</strong> an. Nenn es kurz im Betreff.
              </p>
            ) : null}
            {template ? (
              <ContactForm
                formKey={template.key}
                formTitle={c.form.title || template.name}
                formDescription={template.description}
                submitLabel={template.submit_label}
                fields={template.fields}
                isAuthenticated={false}
                showAuthHint={false}
                showAccountLinks={false}
                enableMultiStep={false}
                cardClassName="border-0 bg-transparent p-0 shadow-none [&>div]:px-0"
                titleClassName="font-league text-5xl font-normal uppercase tracking-normal text-sv-paper"
                descriptionClassName="text-sv-dim"
                fieldsWrapperClassName="md:grid-cols-2"
                submitButtonClassName="h-auto w-full rounded-none bg-sv-red px-7 py-4 text-[0.78rem] font-semibold uppercase tracking-[0.2em] text-white hover:bg-sv-red-bright sm:w-auto"
              />
            ) : (
              <p className="text-sv-dim">
                Das Formular ist gerade nicht verfügbar. Schreib mir bitte direkt an{" "}
                <a href={`mailto:${s.email}`} className="text-sv-paper underline">{s.email}</a>.
              </p>
            )}
            <p className="mt-6 text-xs leading-relaxed text-sv-dim">
              Mit dem Absenden werden deine Angaben zur Bearbeitung der Anfrage gespeichert. Details in der{" "}
              <Link href="/datenschutz" className="text-sv-paper underline underline-offset-4 hover:text-sv-red-bright">
                Datenschutzerklärung
              </Link>
              .
            </p>
          </Reveal>
        </Container>
      </section>
    ),
  };

  return (
    <PageSectionsRenderer
      slug="kontakt"
      pageProps={pageProps}
      defaultOrder={PAGE_SECTION_DEFS.kontakt.map((d) => d.key)}
      sections={sections}
    />
  );
}
