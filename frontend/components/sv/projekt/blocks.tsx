/* eslint-disable @next/next/no-img-element -- Markup des Entwurfs, Bilder sind bereits optimiert (webp) */
import { Carousel } from "@/components/sv/carousel";
import { Fragment } from "react";
import type { ProjectBlock, ProjectMedia } from "@/lib/site/projekte-content";
import { PsPlayer } from "./player";
import { RichLine } from "./rich-text";

const altOf = (m: ProjectMedia) => m.alt || [m.title, m.desc].filter(Boolean).join(": ");

function Heading({ block, id }: { block: ProjectBlock; id: string }) {
  return (
    <>
      {block.eyebrow ? <p className="ps-eyebrow">{block.eyebrow}</p> : null}
      {block.heading ? (
        <h2 className="ps-h2" id={id}>
          {block.heading}
        </h2>
      ) : null}
    </>
  );
}

function FilmBlock({ block, id }: { block: ProjectBlock; id: string }) {
  return (
    <section className={`ps-film ps-film--${block.layout}`} aria-labelledby={block.heading ? id : undefined}>
      <PsPlayer video={block.video} poster={block.poster} playLabel={block.playLabel} duration={block.duration} format={block.layout} />
      <div>
        <Heading block={block} id={id} />
        {block.text ? <p className="ps-text">{block.text}</p> : null}
        {block.list.length > 0 ? (
          <ul className="ps-film__list">
            {block.list.map((li) => (
              <li key={li}>{li}</li>
            ))}
          </ul>
        ) : null}
        {block.meta ? <p className="ps-meta">{block.meta}</p> : null}
      </div>
    </section>
  );
}

function StepsBlock({ block, id }: { block: ProjectBlock; id: string }) {
  return (
    <section className="ps-section" aria-labelledby={block.heading ? id : undefined}>
      <Heading block={block} id={id} />
      <ol className="ps-steps">
        {block.steps.map((s) => (
          <li className="ps-step" key={s.title + s.text}>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Reels (Hochformat) laufen als Karussell, alles andere bleibt Raster. */
function GalleryList({ reels, className, label, children }: { reels: boolean; className: string; label: string; children: React.ReactNode }) {
  if (!reels) return <ul className={className}>{children}</ul>;
  return (
    <Carousel as="ul" label={label} className="ps-reels-carousel">
      {children}
    </Carousel>
  );
}

function GalleryBlock({ block, id }: { block: ProjectBlock; id: string }) {
  const listClass =
    block.variant === "reels"
      ? "ps-gallery ps-gallery--films ps-gallery--reels"
      : block.variant === "films"
        ? "ps-gallery ps-gallery--films"
        : "ps-gallery";
  return (
    <section className="ps-section" aria-labelledby={block.heading ? id : undefined}>
      <Heading block={block} id={id} />
      {block.groups.map((group, gi) => (
        <Fragment key={group.label || gi}>
          {group.label ? <p className="ps-group-label">{group.label}</p> : null}
          <GalleryList reels={block.variant === "reels"} className={listClass} label={group.label || block.heading || "Videos"}>
            {group.items.map((m, i) =>
              block.variant === "photos" ? (
                <li key={m.image + i}>
                  <figure className="ps-tile">
                    <img className="ps-tile__img" src={m.image} alt={altOf(m)} loading="lazy" decoding="async" style={m.position ? { objectPosition: m.position } : undefined} />
                    {m.title || m.desc ? (
                      <figcaption>
                        {m.title ? <span className="ps-tile__title">{m.title}</span> : null}
                        {m.desc ? <span className="ps-tile__desc">{m.desc}</span> : null}
                      </figcaption>
                    ) : null}
                  </figure>
                </li>
              ) : (
                <li className="ps-tile" key={m.video + i}>
                  <PsPlayer
                    video={m.video}
                    poster={m.poster}
                    playLabel={m.playLabel || (m.title ? `${m.title} abspielen` : "")}
                    duration={m.duration}
                    format={block.variant === "reels" ? "portrait" : "wide"}
                  />
                  {m.title || m.desc ? (
                    <p className="ps-tile__cap">
                      {m.title ? <span className="ps-tile__title">{m.title}</span> : null}
                      {m.desc ? <span className="ps-tile__desc">{m.desc}</span> : null}
                    </p>
                  ) : null}
                </li>
              ),
            )}
          </GalleryList>
        </Fragment>
      ))}
    </section>
  );
}

function PhotosBlock({ block }: { block: ProjectBlock }) {
  return (
    <div className="project-photos">
      {block.items.map((m, i) => (
        <figure className="project-photo-card" key={m.image + i}>
          <img src={m.image} alt={altOf(m) || m.caption} loading="lazy" style={m.position ? { objectPosition: m.position } : undefined} />
          {m.caption ? <figcaption>{m.caption}</figcaption> : null}
        </figure>
      ))}
    </div>
  );
}

/** Horizontales Raster aus stummen Loops oder Fotos (portfolio__grid des Entwurfs). */
function GridBlock({ block }: { block: ProjectBlock }) {
  return (
    <ul className="portfolio__grid">
      {block.items.map((m, i) => (
        <li className="portfolio__item" key={(m.video || m.image) + i}>
          {m.video ? (
            <video
              className="portfolio__img portfolio__media"
              data-src={m.video}
              poster={m.poster || undefined}
              muted
              loop
              playsInline
              aria-label={m.alt || undefined}
            >
              <track kind="captions" src="/assets/captions/none.vtt" srcLang="de" label="Keine Sprache" />
            </video>
          ) : (
            <img className="portfolio__img portfolio__media" src={m.image} alt={altOf(m)} loading="lazy" decoding="async" />
          )}
        </li>
      ))}
    </ul>
  );
}

function FeatureBlock({ block }: { block: ProjectBlock }) {
  const m = block.items[0];
  if (!m) return null;
  return (
    <figure className="project-feature">
      <video className="portfolio__media" data-src={m.video} poster={m.poster || undefined} muted loop playsInline aria-label={m.alt || undefined} />
      {m.caption ? <figcaption>{m.caption}</figcaption> : null}
    </figure>
  );
}

export function ProjectBlocks({ slug, blocks }: { slug: string; blocks: ProjectBlock[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        const id = `${slug}-block-${i}`;
        switch (block.type) {
          case "film":
            return block.video ? <FilmBlock key={id} block={block} id={id} /> : null;
          case "steps":
            return <StepsBlock key={id} block={block} id={id} />;
          case "gallery":
            return <GalleryBlock key={id} block={block} id={id} />;
          case "photos":
            return <PhotosBlock key={id} block={block} />;
          case "grid":
            return <GridBlock key={id} block={block} />;
          case "feature":
            return <FeatureBlock key={id} block={block} />;
          case "quote":
            return block.quote ? (
              <blockquote className="ps-quote" key={id}>
                <p>{block.quote}</p>
                {block.author ? <footer>{block.author}</footer> : null}
              </blockquote>
            ) : null;
          case "credit":
            return block.text ? (
              <p className="project-credit" key={id}>
                <RichLine text={block.text} />
              </p>
            ) : null;
          default:
            return null;
        }
      })}
    </>
  );
}
