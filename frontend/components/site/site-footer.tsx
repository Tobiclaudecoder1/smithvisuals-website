import Link from "next/link";
import type { NavLink } from "./site-header";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { DEFAULT_FOOTER_CONFIG, type FooterConfig, type SocialPlatform } from "@/lib/footer/types";
import { SITE_NAME } from "@/lib/brand-config";

const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  twitter: "Twitter / X",
  linkedin: "LinkedIn",
  github: "GitHub",
  website: "Website",
};

const DEFAULT_NAV: NavLink[] = [
  { href: "/#person", label: "Zur Person" },
  { href: "/#schwerpunkte", label: "Schwerpunkte" },
  { href: "/#aktuelles", label: "Aktuelles" },
  { href: "/#kontakt", label: "Kontakt" },
];

const DEFAULT_LEGAL: NavLink[] = [
  { href: "/impressum", label: "Impressum" },
  { href: "/datenschutz", label: "Datenschutz" },
  { href: "/agb", label: "AGB" },
];

function FooterLink({ href, label }: NavLink) {
  return (
    <li>
      <Link href={href} className="text-primary-foreground/80 transition-colors hover:text-accent">
        {label}
      </Link>
    </li>
  );
}

export default function SiteFooter({
  nav,
  legal,
  config,
  locale = "de",
}: {
  nav?: NavLink[];
  legal?: NavLink[];
  config?: FooterConfig;
  locale?: Locale;
}) {
  const t = getDictionary(locale).siteFooter;
  // DB-driven footer settings (system_settings → footer_config), with the
  // code defaults as fallback so the footer stays correct without a config row.
  const cfg = config ?? DEFAULT_FOOTER_CONFIG;
  const navSource = nav && nav.length > 0 ? nav : DEFAULT_NAV;
  const groups = navSource.filter((l) => l.children && l.children.length > 0);
  const standalone = navSource.filter((l) => !l.children || l.children.length === 0);
  const legalLinks = legal && legal.length > 0 ? legal : DEFAULT_LEGAL;
  const year = new Date().getFullYear();
  const socials =
    cfg.socialLinks && cfg.socialLinks.length > 0
      ? cfg.socialLinks.filter((s) => s.url)
      : [];
  const copyright = [cfg.organizationName, cfg.addressLine].filter(Boolean).join(", ");

  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.25fr_2.75fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-extrabold text-accent-foreground">
              {SITE_NAME.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="text-xl font-extrabold tracking-tight">{SITE_NAME}</p>
              <p className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-accent">
                {t.role}
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/70">
            {t.tagline}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-8 text-sm sm:grid-cols-3 lg:grid-cols-4">
          {groups.length > 0 ? (
            groups.map((group) => (
              <nav key={group.label}>
                <p className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-primary-foreground/50">
                  {group.label}
                </p>
                <ul className="space-y-2">
                  {group.href && group.href !== "#" ? (
                    <FooterLink href={group.href} label={group.label} />
                  ) : null}
                  {group.children!.map((child) => (
                    <FooterLink key={child.href} href={child.href} label={child.label} />
                  ))}
                </ul>
              </nav>
            ))
          ) : (
            // Fallback: flat nav (no dropdown structure) → single "Seite" column.
            <nav>
              <p className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-primary-foreground/50">
                {t.sectionPage}
              </p>
              <ul className="space-y-2">
                {standalone.map((l) => (
                  <FooterLink key={l.href} href={l.href} label={l.label} />
                ))}
              </ul>
            </nav>
          )}

          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-primary-foreground/50">
              {t.sectionLegal}
            </p>
            <ul className="space-y-2">
              {groups.length > 0
                ? standalone.map((l) => <FooterLink key={l.href} href={l.href} label={l.label} />)
                : null}
              {cfg.email ? (
                <li>
                  <a
                    href={`mailto:${cfg.email}`}
                    className="text-primary-foreground/80 transition-colors hover:text-accent"
                  >
                    {cfg.email}
                  </a>
                </li>
              ) : null}
              {cfg.phone ? (
                <li>
                  <a
                    href={`tel:${cfg.phone.replace(/[^+\d]/g, "")}`}
                    className="text-primary-foreground/80 transition-colors hover:text-accent"
                  >
                    {cfg.phone}
                  </a>
                </li>
              ) : null}
              {socials.map((s) => (
                <li key={s.platform}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-foreground/80 transition-colors hover:text-accent"
                  >
                    {SOCIAL_LABELS[s.platform] ?? s.platform}
                  </a>
                </li>
              ))}
              {legalLinks.map((l) => (
                <FooterLink key={l.href} href={l.href} label={l.label} />
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-primary-foreground/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-primary-foreground/55 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            © {year}
            {copyright ? ` · ${copyright}` : null}
          </span>
          {cfg.visdp ? (
            <span className="font-mono">
              {t.visdpLabel} {cfg.visdp}
            </span>
          ) : null}
        </div>
        {cfg.creatorName && cfg.creatorUrl ? (
          <div className="mx-auto w-full max-w-6xl px-4 pb-5 text-xs text-primary-foreground/45 sm:px-6">
            Erstellt von{" "}
            <a
              href={cfg.creatorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 transition-colors hover:text-accent hover:underline"
            >
              {cfg.creatorName}
            </a>
          </div>
        ) : null}
      </div>
    </footer>
  );
}
