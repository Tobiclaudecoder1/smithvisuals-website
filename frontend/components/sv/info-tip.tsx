import { useId } from "react";

/**
 * Info-Icon mit Tooltip: ersetzt Unterzeilen unter Überschriften. Der Text
 * steht weiter im DOM (aria-describedby, Suchmaschinen), sichtbar wird er
 * erst bei Hover oder Fokus; auf Touch reicht ein Tipp aufs Icon.
 */
export function InfoTip({ text, label = "Mehr erfahren" }: { text: string; label?: string }) {
  const id = useId();
  if (!text.trim()) return null;
  return (
    <span className="info-tip">
      <button type="button" className="info-tip__btn" aria-label={label} aria-describedby={id}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="7.25" y="7" width="1.5" height="4.75" fill="currentColor" />
          <rect x="7.25" y="4.25" width="1.5" height="1.5" fill="currentColor" />
        </svg>
      </button>
      <span role="tooltip" id={id} className="info-tip__bubble">
        {text}
      </span>
    </span>
  );
}

/** Überschrift plus optionales Info-Icon in einer Zeile. */
export function HeadingWithTip({
  as: Tag = "h2",
  className = "section-title",
  title,
  tip,
}: {
  as?: "h1" | "h2" | "h3";
  className?: string;
  title: React.ReactNode;
  tip?: string;
}) {
  return (
    <div className="heading-tip">
      <Tag className={className}>{title}</Tag>
      {tip ? <InfoTip text={tip} /> : null}
    </div>
  );
}
