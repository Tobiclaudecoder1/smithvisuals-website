import Link from "next/link";
import type { Metadata } from "next";
import SvShell from "@/components/sv/shell";

export const metadata: Metadata = {
  title: "Seite nicht gefunden",
  robots: { index: false, follow: true },
};

// 404 aus dem Entwurf (404.html). Rendert außerhalb der Routengruppen, darum
// mit eigenem Rahmen (Navigation + Footer).
export default function NotFound() {
  return (
    <SvShell>
      <div className="legal-blob" aria-hidden="true" />
      <header className="project-header project-header--plain">
        <div className="container">
          <Link href="/" className="back-btn">
            &larr; Zurück
          </Link>
          <h1 className="project-title section-title">Ups, falsche Abzweigung.</h1>
        </div>
      </header>
      <main id="main-content" className="container project-main">
        <p className="notfound__text">
          Vielleicht hat sich ein Tippfehler eingeschlichen oder die Seite ist umgezogen. Hier geht es direkt weiter:
        </p>
        <p className="notfound__actions">
          <Link href="/" className="btn btn--primary">
            Zur Startseite
          </Link>
          <Link href="/#portfolio" className="btn btn--ghost">
            Projekte ansehen
          </Link>
          <Link href="/#kontakt" className="btn btn--ghost">
            Kontakt aufnehmen
          </Link>
        </p>
      </main>
    </SvShell>
  );
}
