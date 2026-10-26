"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { VideoPlayer } from "./video-player";

/**
 * Button „Showreel ansehen“, der das Showreel in einem Vollbild-Overlay mit
 * Ton im eigenen Player abspielt.
 *
 * Props:
 * - `src`     Video-URL, z. B. "/media/showreel/showreel.mp4" (Pflicht)
 * - `poster`  Standbild, z. B. "/media/showreel/showreel.webp"
 * - `label`   Button-Text, Standard „Showreel ansehen“
 * - `title`   Titel oben links im Player, Standard „Showreel“ (leer = keiner)
 * - `variant` Optik wie ButtonLink: "solid" (Standard) | "outline" | "ghost"
 * - `className` zusätzliche Klassen für den Button
 *
 * Das Overlay wird in den nächsten `.smith`-Wrapper portiert (Tokens, Fonts),
 * damit kein transformierter Vorfahr (Reveal) das `fixed` bricht.
 * Esc oder der Schließen-Knopf schließen; der Fokus springt danach zurück.
 */
export function ShowreelButton({
  src,
  poster,
  label = "Showreel ansehen",
  title = "Showreel",
  variant = "solid",
  className,
}: {
  src: string;
  poster?: string;
  label?: string;
  title?: string;
  variant?: "solid" | "outline" | "ghost";
  className?: string;
}) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState<HTMLElement | null>(null);

  const openOverlay = () => {
    setHost((buttonRef.current?.closest(".smith") as HTMLElement | null) ?? document.body);
    setOpen(true);
  };
  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={openOverlay}
        aria-haspopup="dialog"
        className={cn(
          "group/btn inline-flex items-center justify-center gap-3 px-7 py-4 text-[0.78rem] font-semibold uppercase tracking-[0.2em] transition-all duration-300",
          "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright",
          variant === "solid" && "bg-sv-red text-white hover:bg-sv-red-bright",
          variant === "outline" && "border border-sv-paper/25 text-sv-paper hover:border-sv-paper hover:bg-sv-paper hover:text-sv-ink",
          variant === "ghost" && "px-0 py-2 text-sv-paper hover:text-sv-red-bright",
          className,
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:scale-110"
          fill="currentColor"
          aria-hidden
        >
          <path d="M7 4.5v15l12.5-7.5z" />
        </svg>
        {label}
      </button>
      {host
        ? createPortal(
            <AnimatePresence>
              {open ? <ShowreelOverlay key="showreel" src={src} poster={poster} title={title} onClose={close} /> : null}
            </AnimatePresence>,
            host,
          )
        : null}
    </>
  );
}

function ShowreelOverlay({
  src,
  poster,
  title,
  onClose,
}: {
  src: string;
  poster?: string;
  title?: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) {
        e.preventDefault();
        onClose();
        return;
      }
      // Fokus im Dialog halten.
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={title || "Showreel"}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/95 px-4 py-16 backdrop-blur-sm sm:px-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center border border-white/20 text-sv-paper transition-colors hover:border-sv-red-bright hover:bg-sv-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sv-red-bright sm:right-6 sm:top-6"
        aria-label="Schließen"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <motion.div
        className="pointer-events-none flex w-full justify-center"
        initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: reduced ? 1 : 0.98, transition: { duration: 0.2 } }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <VideoPlayer
          src={src}
          poster={poster}
          title={title || undefined}
          autoPlay
          keyboard="global"
          maxHeight="calc(100dvh - 8rem)"
          className="pointer-events-auto"
        />
      </motion.div>
    </motion.div>
  );
}
