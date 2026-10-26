"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Eigener Videoplayer mit Overlay-Steuerung statt der Browser-Controls.
 *
 * - Großer Play-Knopf in der Mitte, unten Fortschritt (mit Puffer und
 *   Zeitvorschau beim Überfahren), Zeit, Ton, Vollbild, optional ein Titel.
 * - Steuerung blendet sich beim Abspielen nach 2,5 s Ruhe aus und kommt bei
 *   Maus, Touch oder Fokus zurück. Klick spielt/pausiert, Doppelklick = Vollbild.
 * - Tastatur: Leertaste/K Play-Pause, ←/→ (oder J/L, Umschalt+←/→) 5 s,
 *   ↑/↓ Lautstärke, M Ton, F Vollbild.
 *   `keyboard="focus"` (Standard) hört nur, solange der Player den Fokus hat;
 *   `keyboard="global"` hört am Fenster — für modale Ansichten (Lightbox,
 *   Showreel-Overlay). Mit `arrowSeek={false}` bleiben die nackten Pfeiltasten
 *   frei (z. B. zum Blättern), gespult wird dann mit Umschalt+Pfeil oder J/L.
 *   Vom Player behandelte Tasten bekommen `preventDefault()` — umgebende
 *   Handler prüfen `e.defaultPrevented`.
 * - Autoplay mit Ton; blockiert der Browser das, läuft das Video stumm weiter
 *   und ein „Ton an“-Hinweis erscheint.
 * - Größe: Breite = min(100 %, maxHeight × Seitenverhältnis). Das Verhältnis
 *   kommt aus den Metadaten, bis dahin aus `format`. Hoch- und Querformat
 *   passen so ohne schwarze Balken in jede Box.
 */
export type VideoPlayerProps = {
  src: string;
  poster?: string;
  /** Optionaler Titel oben links im Overlay. */
  title?: string;
  /** Startverhältnis, bis die Metadaten geladen sind. */
  format?: "vertical" | "landscape";
  autoPlay?: boolean;
  loop?: boolean;
  /** CSS-Länge für die maximale Höhe, z. B. "82vh". */
  maxHeight?: string;
  keyboard?: "focus" | "global";
  arrowSeek?: boolean;
  className?: string;
  onEnded?: () => void;
};

type Flash = { kind: "play" | "pause" | "back" | "fwd"; id: number };

const HIDE_AFTER_MS = 2500;
const SEEK_STEP = 5;
const EASE = [0.16, 1, 0.3, 1] as const;

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export function VideoPlayer({
  src,
  poster,
  title,
  format = "landscape",
  autoPlay = false,
  loop = false,
  maxHeight = "82vh",
  keyboard = "focus",
  arrowSeek = true,
  className,
  onEnded,
}: VideoPlayerProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const lastSecond = useRef(-1);
  const lastPointer = useRef<string>("mouse");
  const visibleAtDown = useRef(true);
  const reduced = useReducedMotion() ?? false;

  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [waiting, setWaiting] = useState(autoPlay);
  const [error, setError] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [ratio, setRatio] = useState(format === "vertical" ? 9 / 16 : 16 / 9);
  const [fullscreen, setFullscreen] = useState(false);
  const [active, setActive] = useState(true);
  const [holdControls, setHoldControls] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [touchMode, setTouchMode] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);

  const controlsVisible = !playing || active || holdControls || scrubbing || error;

  // --- Sichtbarkeit der Steuerung --------------------------------------------
  const poke = useCallback(() => {
    setActive(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setActive(false), HIDE_AFTER_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  // --- Fortschritt: per rAF direkt ins DOM, React nur einmal pro Sekunde -----
  const sync = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const d = Number.isFinite(v.duration) ? v.duration : 0;
    const frac = d > 0 ? Math.min(1, v.currentTime / d) : 0;
    trackRef.current?.style.setProperty("--sv-progress", String(frac));
    const s = Math.floor(v.currentTime);
    if (s !== lastSecond.current) {
      lastSecond.current = s;
      setCurrent(v.currentTime);
    }
    const ranges = v.buffered;
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= v.currentTime + 0.5 && ranges.end(i) >= v.currentTime) {
        setBuffered(d > 0 ? ranges.end(i) / d : 0);
        break;
      }
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const tick = () => {
      sync();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, sync]);

  // --- Aktionen ---------------------------------------------------------------
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      void v.play().catch(() => {});
      setFlash({ kind: "play", id: Date.now() });
    } else {
      v.pause();
      setFlash({ kind: "pause", id: Date.now() });
    }
  }, []);

  const seekTo = useCallback(
    (t: number) => {
      const v = videoRef.current;
      if (!v || !Number.isFinite(v.duration)) return;
      v.currentTime = Math.max(0, Math.min(v.duration, t));
      sync();
    },
    [sync],
  );

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      seekTo(v.currentTime + delta);
      setFlash({ kind: delta < 0 ? "back" : "fwd", id: Date.now() });
    },
    [seekTo],
  );

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted || v.volume === 0) {
      v.muted = false;
      if (v.volume === 0) v.volume = 0.6;
    } else {
      v.muted = true;
    }
  }, []);

  const changeVolume = useCallback((value: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = Math.max(0, Math.min(1, value));
    v.muted = v.volume === 0;
  }, []);

  const toggleFullscreen = useCallback(() => {
    const root = rootRef.current;
    const v = videoRef.current as WebkitVideo | null;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (root && typeof root.requestFullscreen === "function" && document.fullscreenEnabled) {
      void root.requestFullscreen().catch(() => {});
    } else {
      // iOS Safari kennt Vollbild nur am Video-Element selbst.
      v?.webkitEnterFullscreen?.();
    }
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // --- Autoplay mit Ton, sonst stumm mit Hinweis -----------------------------
  useEffect(() => {
    const v = videoRef.current;
    if (!autoPlay || !v) return;
    v.muted = false;
    v.play().catch((err: unknown) => {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        v.muted = true;
        setSoundBlocked(true);
        void v.play().catch(() => setWaiting(false));
      } else {
        setWaiting(false);
      }
    });
  }, [autoPlay, src]);

  // --- Tastatur ---------------------------------------------------------------
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const isArrow = key.startsWith("Arrow");
      if (target) {
        // Eigene Tasten von Schieberegler und Lautstärke nicht doppelt auswerten.
        if (target.closest("[data-sv-slider]") && (isArrow || key === "Home" || key === "End" || key.startsWith("Page"))) return;
        const field = target.closest("input, textarea, select, [contenteditable='true']");
        if (field && !(field instanceof HTMLInputElement && field.type === "range")) return;
        if (field && isArrow) return;
        // Leertaste/Enter auf einem Button löst den Button aus, nicht den Player.
        if ((key === " " || key === "Enter") && target.closest("button, a")) return;
      }

      let handled = true;
      switch (key) {
        case " ":
        case "k":
          togglePlay();
          break;
        case "j":
          seekBy(-SEEK_STEP);
          break;
        case "l":
          seekBy(SEEK_STEP);
          break;
        case "ArrowLeft":
        case "ArrowRight":
          if (arrowSeek || e.shiftKey) seekBy(key === "ArrowLeft" ? -SEEK_STEP : SEEK_STEP);
          else handled = false;
          break;
        case "ArrowUp":
        case "ArrowDown": {
          const v = videoRef.current;
          if (v) changeVolume((v.muted ? 0 : v.volume) + (key === "ArrowUp" ? 0.1 : -0.1));
          break;
        }
        case "m":
          toggleMute();
          break;
        case "f":
          toggleFullscreen();
          break;
        default:
          handled = false;
      }
      if (handled) {
        e.preventDefault();
        poke();
      }
    },
    [arrowSeek, changeVolume, poke, seekBy, toggleFullscreen, toggleMute, togglePlay],
  );

  useEffect(() => {
    if (keyboard === "global") {
      // Capture am Fenster: läuft vor den Handlern der Lightbox, die dann
      // `defaultPrevented` sieht.
      window.addEventListener("keydown", handleKey, true);
      return () => window.removeEventListener("keydown", handleKey, true);
    }
    const root = rootRef.current;
    if (!root) return;
    root.addEventListener("keydown", handleKey);
    return () => root.removeEventListener("keydown", handleKey);
  }, [handleKey, keyboard]);

  // --- Fortschrittsleiste: Ziehen, Tippen, Vorschau --------------------------
  const fracFromX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const onTrackDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubbing(true);
    const f = fracFromX(e.clientX);
    setHover(f);
    seekTo(f * duration);
  };
  const onTrackMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const f = fracFromX(e.clientX);
    if (e.pointerType === "mouse" || scrubbing) setHover(f);
    if (scrubbing) seekTo(f * duration);
  };
  const onTrackUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setScrubbing(false);
    if (e.pointerType !== "mouse") setHover(null);
  };
  const onTrackKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v) return;
    const map: Record<string, number> = {
      ArrowLeft: v.currentTime - SEEK_STEP,
      ArrowDown: v.currentTime - SEEK_STEP,
      ArrowRight: v.currentTime + SEEK_STEP,
      ArrowUp: v.currentTime + SEEK_STEP,
      PageDown: v.currentTime - duration * 0.1,
      PageUp: v.currentTime + duration * 0.1,
      Home: 0,
      End: duration,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    seekTo(map[e.key]);
    poke();
  };

  // --- Fläche: Klick/Tippen/Doppelklick --------------------------------------
  const onSurfaceDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    lastPointer.current = e.pointerType;
    visibleAtDown.current = controlsVisible;
  };
  const onSurfaceClick = () => {
    if (lastPointer.current !== "mouse") {
      // Touch: erstes Tippen zeigt nur die Steuerung, beim Abspielen blendet
      // ein weiteres Tippen sie wieder aus. Pausiert spielt Tippen ab.
      if (playing && !visibleAtDown.current) return poke();
      if (playing) {
        window.clearTimeout(hideTimer.current);
        return setActive(false);
      }
    }
    togglePlay();
    poke();
  };

  const effectiveVolume = muted ? 0 : volume;
  const remaining = duration > 0 ? Math.max(0, duration - current) : 0;
  const centerVisible = !playing || (touchMode && controlsVisible);

  const rootStyle: CSSProperties = fullscreen
    ? { width: "100%", height: "100%" }
    : { width: `min(100%, calc(${maxHeight} * ${ratio}))`, aspectRatio: String(ratio) };

  const fade = reduced
    ? { visible: { opacity: 1 }, hidden: { opacity: 0 } }
    : { visible: { opacity: 1, y: 0 }, hidden: { opacity: 0, y: 6 } };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={title ? `Videoplayer: ${title}` : "Videoplayer"}
      tabIndex={keyboard === "focus" ? 0 : -1}
      style={rootStyle}
      className={cn(
        "group/player relative mx-auto select-none overflow-hidden bg-black text-sv-paper outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright",
        !controlsVisible && "cursor-none",
        className,
      )}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") poke();
      }}
      onPointerDown={(e) => {
        setTouchMode(e.pointerType !== "mouse");
      }}
      onFocus={poke}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        playsInline
        preload="metadata"
        loop={loop}
        className="absolute inset-0 h-full w-full object-contain"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight);
          setDuration(Number.isFinite(v.duration) ? v.duration : 0);
          setMuted(v.muted);
          setVolume(v.volume);
        }}
        onDurationChange={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onPlay={() => {
          setPlaying(true);
          setEnded(false);
          poke();
        }}
        onPause={() => {
          setPlaying(false);
          setWaiting(false);
          sync();
        }}
        onPlaying={() => setWaiting(false)}
        onWaiting={() => setWaiting(true)}
        onCanPlay={() => setWaiting(false)}
        onSeeked={sync}
        onTimeUpdate={sync}
        onProgress={sync}
        onEnded={() => {
          setPlaying(false);
          setEnded(true);
          onEnded?.();
        }}
        onError={() => {
          setError(true);
          setWaiting(false);
        }}
        onVolumeChange={(e) => {
          const v = e.currentTarget;
          setMuted(v.muted);
          setVolume(v.volume);
          if (!v.muted && v.volume > 0) setSoundBlocked(false);
        }}
      />

      {/* Klickfläche über dem Bild */}
      <div
        aria-hidden
        className="absolute inset-0"
        onPointerDown={onSurfaceDown}
        onClick={onSurfaceClick}
        onDoubleClick={() => {
          if (lastPointer.current === "mouse") toggleFullscreen();
        }}
      />

      {/* Abdunklung oben/unten, damit die Steuerung auf hellem Material lesbar bleibt */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.55),transparent_22%,transparent_62%,rgb(0_0_0/0.82))]"
        initial={false}
        animate={{ opacity: controlsVisible ? 1 : 0 }}
        transition={{ duration: controlsVisible ? 0.2 : 0.5, ease: EASE }}
      />

      {/* Titel */}
      {title ? (
        <motion.p
          className="pointer-events-none absolute left-0 top-0 max-w-[75%] p-4 font-league text-2xl uppercase leading-[0.95] tracking-[0.01em] text-sv-paper sm:p-6 sm:text-3xl"
          initial={false}
          variants={fade}
          animate={controlsVisible ? "visible" : "hidden"}
          transition={{ duration: controlsVisible ? 0.2 : 0.5, ease: EASE }}
        >
          {title}
        </motion.p>
      ) : null}

      {/* „Ton an“, wenn der Browser Autoplay mit Ton blockiert hat */}
      <AnimatePresence>
        {soundBlocked && muted ? (
          <motion.button
            type="button"
            onClick={() => {
              toggleMute();
              poke();
            }}
            className="absolute right-3 top-3 z-20 flex min-h-11 items-center gap-2.5 bg-sv-red px-4 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white shadow-[0_8px_24px_rgb(0_0_0/0.45)] transition-colors hover:bg-sv-red-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4 sm:top-4"
            initial={{ opacity: 0, y: reduced ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            aria-label="Ton einschalten"
          >
            <VolumeIcon level={0} className="h-4 w-4" />
            Ton an
          </motion.button>
        ) : null}
      </AnimatePresence>

      {/* Mitte: Play/Pause/Neu starten, Ladering, Fehler */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <AnimatePresence>
          {error ? (
            <motion.p
              key="error"
              className="max-w-[80%] text-center text-sm leading-relaxed text-sv-paper/85"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              Das Video konnte nicht geladen werden.
              <br />
              <span className="text-sv-dim">Bitte versuch es später noch einmal.</span>
            </motion.p>
          ) : waiting && !centerVisible ? (
            <motion.span
              key="spinner"
              role="status"
              aria-label="Video lädt"
              className="block h-14 w-14"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.25, duration: 0.3 } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
            >
              <Spinner reduced={reduced} />
            </motion.span>
          ) : centerVisible ? (
            <motion.button
              key="center"
              type="button"
              onClick={() => {
                togglePlay();
                poke();
              }}
              aria-label={ended ? "Nochmal abspielen" : playing ? "Pause" : "Abspielen"}
              className={cn(
                "pointer-events-auto group/center relative flex h-20 w-20 items-center justify-center border border-sv-paper/35 bg-black/35 text-sv-paper backdrop-blur-md transition-colors duration-300 sm:h-24 sm:w-24",
                "hover:border-sv-red-bright hover:bg-sv-red focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright",
              )}
              initial={{ opacity: 0, scale: reduced ? 1 : 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduced ? 1 : 1.06, transition: { duration: 0.18 } }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              {/* Feine Ecken-Marken wie im Sucher */}
              <span aria-hidden className="pointer-events-none absolute -inset-2 opacity-0 transition-opacity duration-300 group-hover/center:opacity-100">
                <Corners />
              </span>
              {ended ? (
                <ReplayIcon className="h-8 w-8" />
              ) : playing ? (
                <PauseIcon className="h-8 w-8" />
              ) : (
                <PlayIcon className="ml-1 h-8 w-8" />
              )}
            </motion.button>
          ) : null}
        </AnimatePresence>

        {/* Kurzes Feedback bei Klick oder Taste */}
        <AnimatePresence>
          {flash && !centerVisible ? (
            <motion.span
              key={flash.id}
              aria-hidden
              className="absolute flex h-20 w-20 items-center justify-center bg-black/40 text-sv-paper backdrop-blur-sm"
              initial={{ opacity: 0.95, scale: reduced ? 1 : 0.85 }}
              animate={{ opacity: 0, scale: reduced ? 1 : 1.15 }}
              transition={{ duration: 0.55, ease: EASE }}
              onAnimationComplete={() => setFlash((f) => (f?.id === flash.id ? null : f))}
            >
              {flash.kind === "play" ? (
                <PlayIcon className="ml-1 h-7 w-7" />
              ) : flash.kind === "pause" ? (
                <PauseIcon className="h-7 w-7" />
              ) : (
                <span className="font-league text-3xl tabular-nums leading-none">
                  {flash.kind === "back" ? "−" : "+"}
                  {SEEK_STEP}
                </span>
              )}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Steuerleiste */}
      <motion.div
        className={cn("absolute inset-x-0 bottom-0 z-10 px-2 pb-1 sm:px-4 sm:pb-2", !controlsVisible && "pointer-events-none")}
        initial={false}
        variants={fade}
        animate={controlsVisible ? "visible" : "hidden"}
        transition={{ duration: controlsVisible ? 0.2 : 0.5, ease: EASE }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHoldControls(true);
        }}
        onPointerLeave={() => setHoldControls(false)}
        // Wischen auf der Leiste ist Spulen, nicht Blättern in der Lightbox.
        onTouchStart={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
      >
        {/* Fortschritt */}
        <div
          ref={trackRef}
          data-sv-slider
          role="slider"
          tabIndex={0}
          aria-label="Wiedergabeposition"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          aria-valuetext={`${formatTime(current)} von ${formatTime(duration)}`}
          className="group/track relative mx-2 flex h-11 cursor-pointer touch-none items-center outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-sv-red-bright"
          onPointerDown={onTrackDown}
          onPointerMove={onTrackMove}
          onPointerUp={onTrackUp}
          onPointerCancel={onTrackUp}
          onPointerLeave={() => {
            if (!scrubbing) setHover(null);
          }}
          onKeyDown={onTrackKey}
        >
          <div
            className={cn(
              "relative h-[3px] w-full bg-sv-paper/20 transition-[height] duration-200",
              (hover !== null || scrubbing) && "h-[5px]",
            )}
          >
            <div
              className="absolute inset-y-0 left-0 bg-sv-paper/30 transition-[width] duration-500"
              style={{ width: `${buffered * 100}%` }}
            />
            {hover !== null && !scrubbing ? (
              <div className="absolute inset-y-0 left-0 bg-sv-paper/25" style={{ width: `${hover * 100}%` }} />
            ) : null}
            <div
              className="absolute inset-0 origin-left bg-sv-red-bright"
              style={{ transform: "scaleX(var(--sv-progress, 0))" }}
            />
            <div
              className={cn(
                "absolute top-1/2 h-3.5 w-1.5 -translate-x-1/2 -translate-y-1/2 bg-sv-paper opacity-0 transition-opacity duration-200",
                "group-hover/track:opacity-100 group-focus-visible/track:opacity-100",
                scrubbing && "opacity-100",
              )}
              style={{ left: "calc(var(--sv-progress, 0) * 100%)" }}
            />
          </div>
          {hover !== null && duration > 0 ? (
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-full mb-1 -translate-x-1/2 bg-sv-ink/90 px-2 py-1 font-league text-lg leading-none tabular-nums tracking-[0.02em] text-sv-paper"
              style={{ left: `clamp(1.25rem, ${hover * 100}%, calc(100% - 1.25rem))` }}
            >
              {formatTime(hover * duration)}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          <ControlButton
            label={playing ? "Pause" : ended ? "Nochmal abspielen" : "Abspielen"}
            shortcut="k Space"
            onClick={togglePlay}
          >
            {playing ? <PauseIcon className="h-5 w-5" /> : ended ? <ReplayIcon className="h-5 w-5" /> : <PlayIcon className="ml-0.5 h-5 w-5" />}
          </ControlButton>

          <div className="group/vol flex items-center">
            <ControlButton label={effectiveVolume === 0 ? "Ton einschalten" : "Stummschalten"} shortcut="m" onClick={toggleMute}>
              <VolumeIcon level={effectiveVolume} className="h-5 w-5" />
            </ControlButton>
            <label className="hidden w-0 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(.16,1,.3,1)] group-hover/vol:w-24 group-focus-within/vol:w-24 sm:block">
              <span className="sr-only">Lautstärke</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={effectiveVolume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                aria-valuetext={`${Math.round(effectiveVolume * 100)} %`}
                className="sv-volume mx-2 block h-11 w-20 cursor-pointer appearance-none bg-transparent outline-none [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-1.5 [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-sv-paper [&::-moz-range-track]:h-[3px] [&::-moz-range-track]:bg-sv-paper/25 [&::-webkit-slider-runnable-track]:h-[3px] [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--sv-red-bright)_var(--vol),rgb(242_239_234/0.25)_var(--vol))] [&::-webkit-slider-thumb]:-mt-[5px] [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-1.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-sv-paper focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:outline-offset-2 focus-visible:[&::-webkit-slider-thumb]:outline-sv-red-bright"
                style={{ "--vol": `${effectiveVolume * 100}%` } as CSSProperties}
              />
            </label>
          </div>

          <p className="ml-2 flex items-baseline gap-1.5 whitespace-nowrap tabular-nums" aria-live="off">
            <span className="font-league text-xl leading-none tracking-[0.02em] text-sv-paper sm:text-2xl">{formatTime(current)}</span>
            <span className="text-[0.7rem] font-medium tracking-[0.08em] text-sv-dim">/ {formatTime(duration)}</span>
            <span className="sr-only">, noch {formatTime(remaining)}</span>
          </p>

          <div className="ml-auto">
            <ControlButton label={fullscreen ? "Vollbild beenden" : "Vollbild"} shortcut="f" onClick={toggleFullscreen}>
              <FullscreenIcon exit={fullscreen} className="h-5 w-5" />
            </ControlButton>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function ControlButton({
  label,
  shortcut,
  onClick,
  children,
}: {
  label: string;
  shortcut?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-keyshortcuts={shortcut}
      className="flex h-11 w-11 shrink-0 items-center justify-center text-sv-paper/90 transition-colors duration-150 hover:text-sv-red-bright focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sv-red-bright"
    >
      {children}
    </button>
  );
}

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds % 60);
  const m = Math.floor((seconds / 60) % 60);
  const h = Math.floor(seconds / 3600);
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

// ---------------------------------------------------------------------------
// Icons — eine Strichstärke (1.6), Play/Pause gefüllt.
// ---------------------------------------------------------------------------

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M7 4.5v15l12.5-7.5z" />
    </svg>
  );
}

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M6.5 4.5h3.5v15H6.5zM14 4.5h3.5v15H14z" />
    </svg>
  );
}

function ReplayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v4h4" />
    </svg>
  );
}

function VolumeIcon({ level, className }: { level: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
      {level === 0 ? (
        <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          {level > 0.5 ? <path d="M18 6.5a7.5 7.5 0 0 1 0 11" /> : null}
        </>
      )}
    </svg>
  );
}

function FullscreenIcon({ exit, className }: { exit: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      {exit ? (
        <path d="M9 4.5V9H4.5M15 4.5V9h4.5M9 19.5V15H4.5M15 19.5V15h4.5" />
      ) : (
        <path d="M4.5 9V4.5H9M19.5 9V4.5H15M4.5 15v4.5H9M19.5 15v4.5H15" />
      )}
    </svg>
  );
}

function Corners() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full text-sv-red-bright" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M0 14V0h14M86 0h14v14M100 86v14H86M14 100H0V86" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Spinner({ reduced }: { reduced: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-full w-full", !reduced && "animate-spin [animation-duration:1.1s]")} fill="none" aria-hidden>
      <circle cx="24" cy="24" r="20" stroke="rgb(242 239 234 / 0.18)" strokeWidth="2" />
      <path d="M24 4a20 20 0 0 1 20 20" stroke="var(--sv-red-bright)" strokeWidth="2" strokeLinecap="square" />
    </svg>
  );
}
