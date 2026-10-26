"use client";

import Image from "next/image";
import { useState } from "react";
import { PlayIcon } from "./project-gallery";

/**
 * YouTube erst nach Klick laden. Vorher ist es nur ein Vorschaubild — kein
 * Iframe, keine Cookies. Mit `posterSrc` (eigenes Bild) gibt es bis zum Klick
 * gar keine Verbindung zu YouTube; ohne kommt das Vorschaubild von i.ytimg.com.
 * Danach die datensparsame Variante youtube-nocookie.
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
        <button type="button" onClick={() => setActive(true)} className="group absolute inset-0 block focus-visible:outline-none" aria-label={`Video abspielen: ${title}`}>
          <Image
            src={posterSrc || `https://i.ytimg.com/vi/${safeId}/maxresdefault.jpg`}
            alt=""
            fill
            sizes="(min-width: 1440px) 1440px, 100vw"
            className="object-cover opacity-70 transition-[opacity,scale] duration-700 group-hover:scale-[1.02] group-hover:opacity-90"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-sv-red text-white transition-[scale,background-color] duration-500 group-hover:scale-110 group-hover:bg-sv-red-bright group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-sv-paper sm:size-24">
              <PlayIcon className="size-6 sm:size-8" />
            </span>
          </span>
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pt-10 pb-3 text-left text-xs text-sv-paper/80 sm:px-6 sm:pb-5">
            Beim Abspielen wird eine Verbindung zu YouTube hergestellt.
          </span>
        </button>
      )}
    </div>
  );
}
