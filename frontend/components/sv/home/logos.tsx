/* eslint-disable @next/next/no-img-element */
import type { LogoItem, LogosContent } from "@/lib/site/home/logos";
import ClientsMarqueeBehavior from "../behaviors/clients-marquee";

const isExternal = (href: string) => /^https?:\/\//.test(href);

function LogoEntry({ item, hidden }: { item: LogoItem; hidden?: boolean }) {
  const img = <img src={item.logo} alt={hidden ? "" : item.name} loading={hidden ? undefined : "lazy"} />;
  if (!item.href) return <li className="clients__logo">{img}</li>;
  const ext = isExternal(item.href);
  return (
    <li className="clients__logo">
      <a
        href={item.href}
        tabIndex={hidden ? -1 : undefined}
        target={ext && !hidden ? "_blank" : undefined}
        rel={ext && !hidden ? "noopener noreferrer" : undefined}
      >
        {img}
      </a>
    </li>
  );
}

/** Logo-Laufband (sections/clients.html). Zwei Spuren für den nahtlosen Lauf. */
export function LogosSection({ c }: { c: LogosContent }) {
  const items = c.items.filter((i) => i.logo);
  if (items.length === 0) return null;
  return (
    <section className="clients" id="clients">
      <div className="container clients__header">
        <p className="clients__label">{c.label}</p>
      </div>
      <div className="clients__marquee">
        <ul className="clients__track" aria-label="Meine Kunden">
          {items.map((item, i) => (
            <LogoEntry key={i} item={item} />
          ))}
        </ul>
        <ul className="clients__track" aria-hidden="true">
          {items.map((item, i) => (
            <LogoEntry key={i} item={item} hidden />
          ))}
        </ul>
      </div>
      <ClientsMarqueeBehavior />
    </section>
  );
}
