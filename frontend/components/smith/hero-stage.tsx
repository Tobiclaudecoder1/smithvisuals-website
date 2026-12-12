"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import { ButtonLink } from "@/components/smith/ui";
import { RotatingWords } from "@/components/smith/rotating-words";
import { ShowreelButton } from "@/components/smith/showreel-button";
import {
  BREIT_QUERY,
  fertigBei,
  fortschritt,
  stand,
  timecode,
  zoomMitte,
  zoomZiel,
  type Modus,
} from "@/components/smith/hero/buehne-rechnung";

// ---------------------------------------------------------------------------
// Startseiten-Hero: „Schrift als Fenster“ trifft „Kino-Einzug“.
//
// Eine hohe Sektion, darin eine klebende Bühne. Am Anfang läuft das Showreel
// nur in den Buchstaben von SMITH VISUALS. Beim Scrollen fährt die Kamera in
// das „I“ hinein, bis der Strich zum Bild wird; die schwarze Fläche bleibt
// oben und unten als Kino-Balken (2,39:1) stehen. Danach öffnen die Balken,
// und Titel, Text und Buttons laufen ein.
//
// Die Rechnung steckt in hero/buehne-rechnung.ts. Hier wird pro Bild genau
// einmal geschrieben: ein Satz CSS-Variablen auf die Sektion und ein
// transform-Attribut im SVG. Kein React-State im Scroll-Pfad.
//
// Reduzierte Bewegung und „kein JavaScript“ landen über CSS (globals.css,
// Block „Hero“) direkt im fertigen Standbild — ohne Pin, ohne Autoplay.
// ---------------------------------------------------------------------------

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const VARIABLEN = ["--platte", "--film", "--balken", "--dunkel", "--z1", "--z2", "--tx", "--ak", "--hw"] as const;

export type HeroStageProps = {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  lead: string;
  rotatingWords: string[];
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  videoSrc: string;
  posterSrc: string;
  /** Beschriftung des Showreel-Buttons (Wiedergabe mit Ton). Leer = kein Button. */
  showreelLabel?: string;
};

export function HeroStage({
  eyebrow,
  titleLine1,
  titleLine2,
  lead,
  rotatingWords,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  videoSrc,
  posterSrc,
  showreelLabel = "Showreel mit Ton ansehen",
}: HeroStageProps) {
  // Das Standbild ist das erste, was man sieht (LCP) — früh anfordern.
  preload(posterSrc, { as: "image", fetchPriority: "high" });

  const sektionRef = useRef<HTMLElement | null>(null);
  const buehneRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const tcRef = useRef<HTMLSpanElement | null>(null);
  const wortBreitRef = useRef<SVGTextElement | null>(null);
  const wortSchmalRef = useRef<SVGTextElement | null>(null);
  const zoomBreitRef = useRef<SVGGElement | null>(null);
  const zoomSchmalRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const sektion = sektionRef.current;
    const buehne = buehneRef.current;
    const video = videoRef.current;
    if (!sektion || !buehne || !video) return;

    const mqRuhig = window.matchMedia(REDUCE_QUERY);
    const mqBreit = window.matchMedia(BREIT_QUERY);

    let modus: Modus = mqBreit.matches ? "breit" : "schmal";
    let ziel = 1;
    let mitte = { x: 0, y: 0 };
    let buehneHoehe = 0;
    let sektionHoehe = 0;
    let bedienbar: boolean | null = null;
    let sichtbar = true;
    let raf = 0;
    let tcRaf = 0;
    let letzterTc = "";

    // Maße nur bei Größenänderung und nach dem Laden der Schrift lesen —
    // nie im Scroll-Pfad.
    const messen = (): void => {
      modus = mqBreit.matches ? "breit" : "schmal";
      const wort = modus === "breit" ? wortBreitRef.current : wortSchmalRef.current;
      const schrift = wort ? parseFloat(getComputedStyle(wort).fontSize) || 0 : 0;
      const breite = buehne.clientWidth;
      buehneHoehe = buehne.clientHeight;
      sektionHoehe = sektion.offsetHeight;
      ziel = zoomZiel(breite, buehneHoehe, schrift);
      mitte = zoomMitte(modus, breite, buehneHoehe, schrift);
    };

    const schreibe = (): void => {
      raf = 0;
      if (mqRuhig.matches) return;
      const p = fortschritt(sektion.getBoundingClientRect().top, sektionHoehe, buehneHoehe);
      const s = stand(p, modus, ziel);
      const st = sektion.style;
      st.setProperty("--platte", s.platte.toFixed(4));
      st.setProperty("--film", s.film.toFixed(4));
      st.setProperty("--balken", s.balken.toFixed(4));
      st.setProperty("--dunkel", s.dunkel.toFixed(4));
      st.setProperty("--z1", s.zeile1.toFixed(4));
      st.setProperty("--z2", s.zeile2.toFixed(4));
      st.setProperty("--tx", s.text.toFixed(4));
      st.setProperty("--ak", s.aktionen.toFixed(4));
      st.setProperty("--hw", s.hinweis.toFixed(4));
      const g = modus === "breit" ? zoomBreitRef.current : zoomSchmalRef.current;
      g?.setAttribute(
        "transform",
        `translate(${mitte.x.toFixed(2)} ${mitte.y.toFixed(2)}) scale(${s.zoom.toFixed(4)}) translate(${(-mitte.x).toFixed(2)} ${(-mitte.y).toFixed(2)})`,
      );
      // Nur beim Wechsel ins DOM: solange die Buttons unsichtbar sind, sollen
      // sie keine Klicks schlucken.
      if (s.bedienbar !== bedienbar) {
        bedienbar = s.bedienbar;
        sektion.dataset.bedienbar = bedienbar ? "ja" : "nein";
      }
    };

    const anstossen = (): void => {
      if (!raf) raf = requestAnimationFrame(schreibe);
    };
    const neuMessen = (): void => {
      messen();
      anstossen();
    };

    // Timecode am echten Film: läuft nur, solange die Bühne sichtbar ist.
    const tcSchleife = (): void => {
      tcRaf = requestAnimationFrame(tcSchleife);
      const tc = timecode(video.currentTime);
      if (tc !== letzterTc && tcRef.current) {
        letzterTc = tc;
        tcRef.current.textContent = tc;
      }
    };

    const wiedergabe = (): void => {
      const laufen = sichtbar && !mqRuhig.matches && document.visibilityState === "visible";
      if (laufen) {
        void video.play().catch(() => {});
        if (!tcRaf) tcRaf = requestAnimationFrame(tcSchleife);
      } else {
        video.pause();
        if (tcRaf) cancelAnimationFrame(tcRaf);
        tcRaf = 0;
      }
    };

    const beiRuhigWechsel = (): void => {
      if (mqRuhig.matches) {
        // Zurück auf die Werte aus dem Stylesheet (= ruhiges Standbild).
        for (const v of VARIABLEN) sektion.style.removeProperty(v);
        delete sektion.dataset.bedienbar;
        bedienbar = null;
        zoomBreitRef.current?.removeAttribute("transform");
        zoomSchmalRef.current?.removeAttribute("transform");
      } else {
        neuMessen();
      }
      wiedergabe();
    };

    messen();
    schreibe();

    const io = new IntersectionObserver(([eintrag]) => {
      sichtbar = eintrag.isIntersecting;
      wiedergabe();
    });
    io.observe(sektion);

    const ro = new ResizeObserver(neuMessen);
    ro.observe(buehne);
    ro.observe(sektion);

    // Lenis treibt das Fenster-Scrollen selbst an, die scroll-Events kommen
    // also auch mit Smooth-Scroll hier an.
    window.addEventListener("scroll", anstossen, { passive: true });
    mqBreit.addEventListener("change", neuMessen);
    mqRuhig.addEventListener("change", beiRuhigWechsel);
    document.addEventListener("visibilitychange", wiedergabe);
    void document.fonts?.ready.then(neuMessen);

    return () => {
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", anstossen);
      mqBreit.removeEventListener("change", neuMessen);
      mqRuhig.removeEventListener("change", beiRuhigWechsel);
      document.removeEventListener("visibilitychange", wiedergabe);
      if (raf) cancelAnimationFrame(raf);
      if (tcRaf) cancelAnimationFrame(tcRaf);
    };
  }, []);

  // Tastatur: Wer per Tab auf einen Button springt, bevor der Titel steht,
  // bekommt die Bühne bis zum fertigen Bild vorgespult.
  const beiFokus = (): void => {
    const sektion = sektionRef.current;
    const buehne = buehneRef.current;
    if (!sektion || !buehne || sektion.dataset.bedienbar !== "nein") return;
    const modus: Modus = window.matchMedia(BREIT_QUERY).matches ? "breit" : "schmal";
    const oben = sektion.getBoundingClientRect().top + window.scrollY;
    const strecke = sektion.offsetHeight - buehne.clientHeight;
    window.scrollTo({ top: oben + strecke * fertigBei(modus), behavior: "instant" });
  };

  return (
    <section ref={sektionRef} className="sv-hero relative" aria-labelledby="sv-hero-titel">
      <noscript>
        <style>{`.sv-hero{--platte:0;--film:1;--balken:0;--dunkel:1;--z1:1;--z2:1;--tx:1;--ak:1;--hw:0}`}</style>
      </noscript>

      <div ref={buehneRef} className="sv-hero__buehne sticky top-0 flex h-svh flex-col justify-end overflow-hidden bg-sv-ink">
        {/* Film — fährt beim Hineinzoomen leicht zurück (Gegenbewegung). */}
        <div aria-hidden className="sv-hero__film absolute inset-0">
          <video
            ref={videoRef}
            className="sv-hero__video h-full w-full object-cover"
            src={videoSrc}
            poster={posterSrc}
            muted
            loop
            playsInline
            preload="auto"
            tabIndex={-1}
          />
        </div>

        {/* Abdunklung für den Titel. */}
        <div aria-hidden className="sv-hero__dunkel pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,7,9,0.5)_0%,rgba(6,7,9,0.1)_32%,rgba(6,7,9,0.62)_66%,#060709_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_85%,rgba(161,25,25,0.32),transparent_55%)]" />
        </div>

        {/* Kino-Balken 2,39:1 — liegen von Anfang an unter der Fläche, damit
            das Bild beim Öffnen der Schrift schon im Kinoformat steht. */}
        <div aria-hidden className="sv-hero__balken sv-hero__balken--oben" />
        <div aria-hidden className="sv-hero__balken sv-hero__balken--unten" />

        {/* Die Fläche mit dem Schriftfenster. Zwei Fassungen: einzeilig quer,
            zweizeilig hochkant — CSS blendet die jeweils andere aus. */}
        <svg aria-hidden className="sv-hero__platte sv-hero__platte--breit absolute inset-0 h-full w-full" focusable="false">
          <defs>
            <mask id="sv-hero-maske-breit" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <rect width="100%" height="100%" fill="#fff" />
              <g ref={zoomBreitRef}>
                <text ref={wortBreitRef} className="sv-hero__wort" x="50%" y="50%" dy="0.3675em" textAnchor="middle" fill="#000">
                  SMITH VISUALS
                </text>
              </g>
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="#060709" mask="url(#sv-hero-maske-breit)" />
        </svg>
        <svg aria-hidden className="sv-hero__platte sv-hero__platte--schmal absolute inset-0 h-full w-full" focusable="false">
          <defs>
            <mask id="sv-hero-maske-schmal" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <rect width="100%" height="100%" fill="#fff" />
              <g ref={zoomSchmalRef}>
                <text ref={wortSchmalRef} className="sv-hero__wort" x="50%" y="50%" textAnchor="middle" fill="#000">
                  <tspan x="50%" dy="-0.06em">SMITH</tspan>
                  <tspan x="50%" dy="0.855em">VISUALS</tspan>
                </text>
              </g>
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="#060709" mask="url(#sv-hero-maske-schmal)" />
        </svg>

        {/* Kamera-Einblendung: Aufnahme, Timecode, Bildecken. Wandert mit der
            Kante des Kinoformats. */}
        <div aria-hidden className="sv-hero__rahmen pointer-events-none absolute inset-x-0 top-0 h-full">
          <div className="sv-hero__kopf absolute inset-x-5 top-0 flex flex-col gap-1.5 sm:inset-x-8 sm:flex-row sm:items-center sm:justify-between lg:inset-x-12 [text-shadow:0_1px_10px_rgba(0,0,0,0.55)]">
            <p className="flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-sv-paper/85 tabular-nums">
              <span className="sv-hero__rec inline-block h-2 w-2 rounded-full bg-sv-red-bright" />
              <span>Rec</span>
              <span ref={tcRef} className="text-sv-paper/60">
                00:00:00:00
              </span>
            </p>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-sv-paper/60 sm:text-[0.64rem] sm:tracking-[0.24em]">{eyebrow}</p>
          </div>
          <span className="sv-hero__ecke sv-hero__ecke--lo" />
          <span className="sv-hero__ecke sv-hero__ecke--ro" />
          <span className="sv-hero__ecke sv-hero__ecke--lu" />
          <span className="sv-hero__ecke sv-hero__ecke--ru" />
        </div>

        {/* Scroll-Hinweis — nur am Anfang, solange noch kein Titel steht. */}
        <div aria-hidden className="sv-hero__hinweis pointer-events-none absolute inset-x-0 bottom-7 flex flex-col items-center gap-3">
          <span className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-sv-paper/55">Scrollen</span>
          <span className="sv-hero__linie relative block h-10 w-px overflow-hidden bg-sv-paper/15" />
        </div>

        {/* Titel, Text, Buttons. */}
        <div className="sv-hero__text relative mx-auto w-full max-w-[90rem] px-5 pb-12 pt-28 sm:px-8 sm:pb-16 lg:px-12" onFocusCapture={beiFokus}>
          <h1 id="sv-hero-titel" className="text-[clamp(3.6rem,10.5vw,9.5rem)] leading-[0.86] text-sv-paper">
            <span className="sv-hero__zeile">
              <span className="sv-hero__zeile-innen sv-hero__zeile-innen--1">{titleLine1}</span>
            </span>
            <span className="sv-hero__zeile">
              <span className="sv-hero__zeile-innen sv-hero__zeile-innen--2 text-sv-red-bright">{titleLine2}</span>
            </span>
          </h1>
          <div className="mt-8 grid gap-8 sm:mt-10 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-10">
            <div className="sv-hero__lead max-w-xl">
              <p className="text-base leading-relaxed text-sv-paper/80 sm:text-lg">{lead}</p>
              <p className="mt-5 font-league text-3xl uppercase text-sv-paper/50 sm:text-4xl">
                Ich produziere <RotatingWords words={rotatingWords} />
              </p>
            </div>
            <div className="sv-hero__aktionen flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
              <ButtonLink href={primaryHref}>{primaryLabel}</ButtonLink>
              <ButtonLink href={secondaryHref} variant="outline">
                {secondaryLabel}
              </ButtonLink>
              {showreelLabel ? (
                <ShowreelButton src={videoSrc} poster={posterSrc} label={showreelLabel} variant="ghost" className="sm:ml-3" />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
