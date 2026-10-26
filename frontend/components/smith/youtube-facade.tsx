"use client";

import Image from "next/image";
import { useState } from "react";
import { PlayIcon } from "./project-gallery";

/**
 * YouTube erst nach Klick laden. Vorher ist es nur ein Vorschaubild von
 * i.ytimg.com — kein Iframe, keine Cookies, keine Verbindung zu YouTube, bis
 * jemand bewusst abspielt. Danach die datensparsame Variante youtube-nocookie.
 */
export function YouTubeFacade({ id, title, posterSrc }: { id: string; title: string; posterSrc?: string }) {
  const [active, setActive] = useState(false);
  const safeId = encodeURIComponent(id);

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {active ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${safeId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button type="button" onClick={() => setActive(true)} className="group absolute inset-0 block" aria-label={`Video abspielen: ${title}`}>
          <Image
            src={posterSrc || `https://i.ytimg.com/vi/${safeId}/maxresdefault.jpg`}
            alt=""
            fill
            sizes="(min-width: 1440px) 1440px, 100vw"
            className="object-cover opacity-70 transition-all duration-700 group-hover:scale-[1.02] group-hover:opacity-90"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-sv-red text-white transition-transform duration-500 group-hover:scale-110">
              <PlayIcon className="h-8 w-8" />
            </span>
          </span>
          <span className="absolute bottom-4 left-4 text-[0.68rem] uppercase tracking-[0.2em] text-sv-paper/60">
            Beim Abspielen wird eine Verbindung zu YouTube hergestellt.
          </span>
        </button>
      )}
    </div>
  );
}
