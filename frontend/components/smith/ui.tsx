import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/site/motion";

// ---------------------------------------------------------------------------
// Bausteine der öffentlichen Seite — Buttons, Überschriften, Abschlussblock.
// Reine Server-Komponenten bis auf Reveal (Client, scroll-getriggert).
// ---------------------------------------------------------------------------

type ButtonProps = {
  href: string;
  children: ReactNode;
  variant?: "solid" | "outline" | "ghost";
  className?: string;
  external?: boolean;
};

export function ButtonLink({ href, children, variant = "solid", className, external }: ButtonProps) {
  const classes = cn(
    "group/btn inline-flex items-center justify-center gap-3 px-7 py-4 text-[0.78rem] font-semibold uppercase tracking-[0.2em] transition-all duration-300",
    "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright",
    variant === "solid" && "bg-sv-red text-white hover:bg-sv-red-bright",
    variant === "outline" && "border border-sv-paper/25 text-sv-paper hover:border-sv-paper hover:bg-sv-paper hover:text-sv-ink",
    variant === "ghost" && "px-0 py-2 text-sv-paper hover:text-sv-red-bright",
    className,
  );
  const arrow = (
    <span aria-hidden className="transition-transform duration-300 group-hover/btn:translate-x-1">
      →
    </span>
  );
  if (external || /^(https?:|mailto:|tel:)/.test(href)) {
    return (
      <a href={href} className={classes} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
        {children}
        {arrow}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
      {arrow}
    </Link>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("sv-eyebrow", className)}>{children}</p>;
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "left",
  className,
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  align?: "left" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <Reveal className={cn(align === "center" && "mx-auto text-center", "max-w-4xl", className)}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <Tag className={cn("mt-5 text-[clamp(3rem,7vw,6.5rem)] text-sv-paper", Tag === "h1" && "text-[clamp(3.5rem,10vw,9rem)]")}>
        {title}
      </Tag>
      {lead ? (
        <p className={cn("mt-6 max-w-2xl text-base leading-relaxed text-sv-dim sm:text-lg", align === "center" && "mx-auto")}>
          {lead}
        </p>
      ) : null}
    </Reveal>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[90rem] px-5 sm:px-8 lg:px-12", className)}>{children}</div>;
}

/** Kopfbereich der Unterseiten: viel Luft, große Headline, feine Linie. */
export function PageHero({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) {
  return (
    <section className="relative overflow-hidden border-b border-sv-line pt-40 pb-16 sm:pt-48 sm:pb-24">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] h-[36rem] w-[36rem] rounded-full bg-sv-red/20 blur-[140px]"
      />
      <Container className="relative">
        <SectionHeading as="h1" eyebrow={eyebrow} title={title} lead={lead} />
      </Container>
    </section>
  );
}

/** Abschlussblock jeder Seite. */
export function CtaBand({
  eyebrow,
  title,
  lead,
  label,
  href,
}: {
  eyebrow?: string;
  title: string;
  lead: string;
  label: string;
  href: string;
}) {
  return (
    <section className="relative overflow-hidden border-t border-sv-line py-28 sm:py-40">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(161,25,25,0.28),transparent_65%)]" />
      <Container className="relative text-center">
        <Reveal>
          {eyebrow ? <Eyebrow className="justify-center">{eyebrow}</Eyebrow> : null}
          <h2 className="mx-auto mt-6 max-w-5xl text-[clamp(3.5rem,11vw,10rem)] text-sv-paper">{title}</h2>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-sv-dim sm:text-lg">{lead}</p>
          <div className="mt-10 flex justify-center">
            <ButtonLink href={href}>{label}</ButtonLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
