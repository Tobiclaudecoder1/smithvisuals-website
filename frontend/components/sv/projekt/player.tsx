"use client";

import { useEffect, useRef, useState } from "react";

// Port von js/project-player.js: Filme auf Projektseiten starten erst per
// Klick, mit Ton und Steuerung. Es läuft immer nur ein Film gleichzeitig.
const playing = new Set<HTMLVideoElement>();

export function PsPlayer({
  video,
  poster,
  playLabel,
  duration,
  format,
}: {
  video: string;
  poster: string;
  playLabel: string;
  duration: string;
  format: "portrait" | "wide";
}) {
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!started || !v) return;
    playing.add(v);
    const onPlay = () => playing.forEach((o) => o !== v && o.pause());
    v.addEventListener("play", onPlay);
    v.play().catch(() => {});
    v.focus();
    return () => {
      v.removeEventListener("play", onPlay);
      playing.delete(v);
    };
  }, [started]);

  return (
    <div className={`ps-player ps-player--${format}`}>
      {started ? (
        <video
          ref={ref}
          src={video}
          poster={poster || undefined}
          controls
          playsInline
          preload="auto"
          aria-label={playLabel || "Film"}
        />
      ) : (
        <button
          type="button"
          className="ps-player__btn"
          aria-label={playLabel || "Film abspielen"}
          onClick={() => {
            playing.forEach((o) => o.pause());
            setStarted(true);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {poster ? <img src={poster} alt="" loading="lazy" /> : null}
          <span className="ps-player__icon" aria-hidden="true" />
          {duration ? <span className="ps-player__label">{duration}</span> : null}
        </button>
      )}
    </div>
  );
}
