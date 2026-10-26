"use client";

import { cn } from "@/lib/utils";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type InViewLiftProps = {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
};

const emptySubscribe = () => () => {};

// True on the client when the lift animation should be skipped entirely
// (reduced-motion preference or no IntersectionObserver support). Returns false
// during SSR/first render so the initial markup matches the server.
function getSkipAnimation() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (typeof IntersectionObserver === "undefined") return true;
  return false;
}

export default function InViewLift({
  children,
  className,
  delayMs = 0,
}: InViewLiftProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  // Resolved synchronously on the client; gates whether we wire up the observer.
  const skipAnimation = useSyncExternalStore(
    emptySubscribe,
    getSkipAnimation,
    () => false,
  );

  useEffect(() => {
    if (skipAnimation) return;

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        setIsVisible(true);
        observer.disconnect();
      },
      { threshold: 0.14, rootMargin: "-6% 0px -8% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [skipAnimation]);

  const lifted = isVisible || skipAnimation;

  return (
    <div
      ref={ref}
      className={cn(
        "transition-[opacity,transform,filter] duration-700 ease-out motion-reduce:transition-none",
        lifted ? "translate-y-0 opacity-100 blur-0" : "translate-y-4 opacity-0 blur-[1px]",
        className,
      )}
      style={{ transitionDelay: `${Math.max(0, delayMs)}ms` }}
    >
      {children}
    </div>
  );
}

