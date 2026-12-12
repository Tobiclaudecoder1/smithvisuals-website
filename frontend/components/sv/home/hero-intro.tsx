import type { HeroIntroContent, HeroStatViz } from "@/lib/site/home/hero-intro";
import HeroStatsBehavior from "../behaviors/hero-stats";

const VIZ_CARD: Record<HeroStatViz, string> = { grid: "hs-card--day", stack: "hs-card--proj", graph: "hs-card--vid" };

function Viz({ kind }: { kind: HeroStatViz }) {
  if (kind === "grid") {
    return (
      <div className="hs-chart hs-viz hs-viz--grid" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => (
          <span key={i} className="hs-tile" style={{ "--i": i } as React.CSSProperties} />
        ))}
      </div>
    );
  }
  if (kind === "stack") {
    return (
      <div className="hs-chart hs-viz hs-viz--stack" aria-hidden="true">
        <span className="hs-folder hs-folder--4" />
        <span className="hs-folder hs-folder--3" />
        <span className="hs-folder hs-folder--2" />
        <span className="hs-folder hs-folder--1">
          <i />
          <i />
          <i />
        </span>
      </div>
    );
  }
  return (
    <div className="hs-chart hs-viz hs-viz--graph" aria-hidden="true">
      <svg viewBox="0 0 240 96" preserveAspectRatio="none" className="hs-graph">
        <defs>
          <linearGradient id="hsArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ef4444" stopOpacity=".45" />
            <stop offset="1" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="hs-grid-lines">
          <line x1="0" y1="24" x2="240" y2="24" />
          <line x1="0" y1="48" x2="240" y2="48" />
          <line x1="0" y1="72" x2="240" y2="72" />
        </g>
        <g className="hs-curve">
          <path className="hs-area" d="M0,90 C30,88 50,84 75,78 S120,66 145,52 S190,24 222,12 L222,96 L0,96 Z" />
          <path className="hs-line" pathLength={1} d="M0,90 C30,88 50,84 75,78 S120,66 145,52 S190,24 222,12" />
        </g>
      </svg>
      <span className="hs-peak">
        <svg viewBox="0 0 24 24">
          <path d="M9 7l8 5-8 5z" />
        </svg>
      </span>
    </div>
  );
}

/** Einleitung unter dem Kopfbereich (sections/hero-intro.html). */
export function HeroIntroSection({ c }: { c: HeroIntroContent }) {
  return (
    <section className="hero-intro" id="hero-intro">
      <div className="container hero-intro__inner reveal--stagger">
        {c.eyebrow ? <p className="eyebrow reveal">{c.eyebrow}</p> : null}
        <p className="hero-intro__lead reveal">{c.lead}</p>
        {c.trust ? <p className="hero-intro__trust reveal">{c.trust}</p> : null}
        <div className="hero-intro__actions reveal">
          <a href={c.primaryHref} className="btn btn--primary">
            {c.primaryLabel}
          </a>
          {c.secondaryLabel ? (
            <a href={c.secondaryHref} className="btn btn--ghost">
              {c.secondaryLabel}
            </a>
          ) : null}
        </div>
        {c.stats.length > 0 ? (
          <div className="hero-stats reveal" aria-label="Smith Visuals in Zahlen">
            {c.stats.map((s) => {
              const n = parseInt(s.count, 10);
              return (
                <div key={s.label} className={`hs-card ${VIZ_CARD[s.viz] ?? VIZ_CARD.grid}`}>
                  <span className="hs-glare" aria-hidden="true" />
                  <Viz kind={s.viz} />
                  <p className="hs-num">
                    {Number.isFinite(n) ? (
                      <span className="hs-count" data-count={n}>
                        {n}
                      </span>
                    ) : (
                      s.count
                    )}
                    {s.suffix}
                  </p>
                  <p className="hs-label">{s.label}</p>
                  {s.sub ? <p className="hs-sub">{s.sub}</p> : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      <HeroStatsBehavior />
    </section>
  );
}
