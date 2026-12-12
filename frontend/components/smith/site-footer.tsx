import Link from "next/link";
import type { StudioContent } from "@/lib/site/studio-content";
import type { SmithNavLink } from "./site-header";
import { Container } from "./ui";

/** Footer: Kontakt groß, darunter Navigation, Adresse, Profile und Rechtliches. */
export default function SmithFooter({
  studio,
  nav,
  legal,
}: {
  studio: StudioContent;
  nav: SmithNavLink[];
  legal: SmithNavLink[];
}) {
  const year = new Date().getFullYear();
  const socials = [
    { label: "Instagram", href: studio.instagramHref },
    { label: "WhatsApp", href: studio.whatsappHref },
    { label: "LinkedIn", href: studio.linkedinHref },
  ].filter((s) => s.href.trim());

  return (
    <footer className="relative border-t border-sv-line bg-[#040506]">
      <Container className="pt-20 sm:pt-28">
        <div className="flex flex-col gap-6 border-b border-sv-line pb-16 lg:flex-row lg:items-end lg:justify-between">
          <a
            href={`mailto:${studio.email}`}
            className="break-all font-league text-[clamp(2.75rem,8vw,7.5rem)] uppercase leading-[0.9] text-sv-paper transition-colors hover:text-sv-red-bright focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright sm:break-normal"
          >
            {studio.email}
          </a>
          <a
            href={studio.phoneHref}
            className="text-lg text-sv-paper/75 tabular-nums transition-colors hover:text-sv-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright lg:pb-3"
          >
            {studio.phone}
          </a>
        </div>

        <div className="grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-league text-3xl uppercase leading-none">
              <span className="text-sv-red-bright">Smith</span> Visuals
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-sv-dim">
              Videografie und Fotografie aus {studio.region}.
            </p>
          </div>
          <FooterColumn title="Navigation">
            {nav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors hover:text-sv-paper">{l.label}</Link>
              </li>
            ))}
          </FooterColumn>
          <FooterColumn title="Studio">
            <li>{studio.owner}</li>
            <li>{studio.street}</li>
            <li>{studio.city}</li>
          </FooterColumn>
          <FooterColumn title="Folgen">
            {socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-sv-paper">
                  {s.label}
                </a>
              </li>
            ))}
          </FooterColumn>
        </div>

        <div className="flex flex-col gap-4 border-t border-sv-line py-8 text-xs text-sv-paper/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {studio.owner} · {studio.name}. Alle Rechte vorbehalten.</p>
          <ul className="flex flex-wrap gap-6">
            {legal.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="uppercase tracking-[0.18em] transition-colors hover:text-sv-paper">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-sv-paper/40">{title}</p>
      <ul className="mt-5 space-y-3 text-sm text-sv-paper/75">{children}</ul>
    </div>
  );
}
