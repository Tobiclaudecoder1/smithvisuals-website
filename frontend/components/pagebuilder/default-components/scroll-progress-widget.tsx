"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

export type ScrollProgressWidgetProps = {
  enabled?: boolean;
  position?: "top" | "bottom";
  height?: number;
  progressColor?: string;
  trackColor?: string;
  showPercentage?: boolean;
  className?: string;
};

function getScrollProgress() {
  if (typeof window === "undefined") return 0;

  const doc = document.documentElement;
  const scrollTop = window.scrollY || doc.scrollTop || 0;
  const total = doc.scrollHeight - window.innerHeight;
  if (total <= 0) return 0;

  const value = (scrollTop / total) * 100;
  return Math.max(0, Math.min(100, value));
}

export default function ScrollProgressWidget({
  enabled = true,
  position = "top",
  height = 4,
  progressColor = "linear-gradient(90deg, #ef4444, #f97316)",
  trackColor = "rgba(15, 23, 42, 0.2)",
  showPercentage = false,
  className,
}: ScrollProgressWidgetProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      setProgress(getScrollProgress());
    };

    const onScrollOrResize = () => {
      cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, []);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 z-70 overflow-hidden",
          position === "top" ? "top-0" : "bottom-0",
          className,
        )}
        style={{ height: `${height}px`, background: trackColor }}
        aria-hidden
      >
        <div
          className="h-full origin-left transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%`, background: progressColor }}
        />
      </div>

      {showPercentage ? (
        <div
          className={cn(
            "pointer-events-none fixed right-3 z-71 rounded-md border border-border/70 bg-card/90 px-2 py-1 text-xs shadow-md backdrop-blur",
            position === "top" ? "top-3" : "bottom-3",
          )}
        >
          {Math.round(progress)}%
        </div>
      ) : null}
    </>
  );
}
