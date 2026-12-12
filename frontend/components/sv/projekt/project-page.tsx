import Link from "next/link";
import type { ProjectPage } from "@/lib/site/projekte-content";
import { ProjectBlocks } from "./blocks";

/** Projektseite im Aufbau des Entwurfs: Kopf mit Eckdaten, Blöcke, Aufruf. */
export function ProjectPageView({ project }: { project: ProjectPage }) {
  return (
    <>
      <header className="project-header">
        <div className="container">
          <Link href="/projekte" className="back-btn">
            &larr; Zurück zur Übersicht
          </Link>
          <h1 className="project-title section-title">{project.title}</h1>
          {project.lead ? <p className="project-lead">{project.lead}</p> : null}
          {project.facts.length > 0 ? (
            <dl className="project-facts">
              {project.facts.map((f) => (
                <div className="project-fact" key={f.label + f.value}>
                  <dt className="project-fact__label">{f.label}</dt>
                  <dd className="project-fact__value">{f.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </header>

      <main id="main-content" className="container project-main">
        <ProjectBlocks slug={project.slug} blocks={project.blocks} />

        {project.cta.title ? (
          <div className="project-cta">
            <h2 className="section-title project-cta__title">{project.cta.title}</h2>
            {project.cta.text ? <p className="project-cta__text">{project.cta.text}</p> : null}
            {project.cta.label && project.cta.href ? (
              <Link href={project.cta.href} className="btn btn--primary">
                {project.cta.label}
              </Link>
            ) : null}
          </div>
        ) : null}
      </main>
    </>
  );
}
