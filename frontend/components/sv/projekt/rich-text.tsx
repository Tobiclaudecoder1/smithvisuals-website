import { Fragment } from "react";

/** Text mit Links im Format [Beschriftung](/ziel). Externe Ziele öffnen in neuem Tab. */
export function RichLine({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(<Fragment key={last}>{text.slice(last, m.index)}</Fragment>);
    const href = m[2];
    const external = /^https?:\/\//.test(href);
    parts.push(
      <a key={m.index} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<Fragment key={last}>{text.slice(last)}</Fragment>);
  return <>{parts}</>;
}
