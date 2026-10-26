import type { Metadata } from "next";
import SmithSiteShell from "@/components/smith/site-shell";
import { ButtonLink, Container } from "@/components/smith/ui";

export const metadata: Metadata = {
  title: "Seite nicht gefunden",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <SmithSiteShell>
      <section className="relative flex min-h-[80svh] items-center overflow-hidden pt-28">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(161,25,25,0.25),transparent_60%)]" />
        <Container className="relative">
          <h1 className="text-[clamp(5rem,20vw,18rem)] leading-[0.8] text-sv-paper">
            Cut<span className="text-sv-red-bright">.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-sv-dim">
            Diese Seite hat es nicht in den finalen Schnitt geschafft. Sie existiert nicht oder nicht mehr (Fehler 404).
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/">Zur Startseite</ButtonLink>
            <ButtonLink href="/portfolio" variant="outline">
              Portfolio ansehen
            </ButtonLink>
          </div>
        </Container>
      </section>
    </SmithSiteShell>
  );
}
