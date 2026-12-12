"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Führt ein DOM-Skript aus dem Entwurf (js/*.js) nach dem Rendern aus und
 * räumt beim Verlassen der Seite wieder auf. Die Abschnitte selbst sind
 * Server-Komponenten mit dem Markup des Entwurfs; die Skripte hängen sich wie
 * im Original per id/Klasse daran. `init` gibt die Aufräumfunktion zurück.
 */
export function useBehavior(init: () => (() => void) | void) {
  const pathname = usePathname();
  useEffect(() => {
    const cleanup = init();
    return () => {
      if (typeof cleanup === "function") cleanup();
    };
    // init ist pro Komponente konstant; neu laufen nur bei Seitenwechsel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}

/** Sammelt Listener, damit Aufräumen nicht in jedem Skript von Hand passiert. */
export function listeners() {
  const offs: Array<() => void> = [];
  return {
    on<K extends keyof HTMLElementEventMap>(
      el: EventTarget | null | undefined,
      type: K | string,
      fn: (e: any) => void, // eslint-disable-line @typescript-eslint/no-explicit-any
      opts?: AddEventListenerOptions | boolean,
    ) {
      if (!el) return;
      el.addEventListener(type, fn as EventListener, opts);
      offs.push(() => el.removeEventListener(type, fn as EventListener, opts));
    },
    add(off: () => void) {
      offs.push(off);
    },
    off() {
      offs.splice(0).forEach((f) => f());
    },
  };
}
