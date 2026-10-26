"use client";

import { cn } from "@/lib/utils";
import { Navigation } from "lucide-react";
import { useMemo, useState } from "react";

export type FixedSectionJumpItem = {
  key: string;
  label: string;
};

export type FixedSectionJumpProps = {
  enabled?: boolean;
  title?: string;
  buttonLabel?: string;
  offsetTop?: number;
  items?: FixedSectionJumpItem[];
};

const fallbackItems: FixedSectionJumpItem[] = [
  { key: "hero1", label: "Hero" },
  { key: "pricingOverview1", label: "Pricing" },
  { key: "faq1", label: "FAQ" },
];

export default function FixedSectionJump({
  enabled = true,
  title,
  buttonLabel,
  offsetTop = 96,
  items = fallbackItems,
}: FixedSectionJumpProps) {
  const [open, setOpen] = useState(false);

  const resolvedItems = useMemo(
    () => items.filter((item) => item.key.trim().length > 0 && item.label.trim().length > 0),
    [items],
  );

  const jumpTo = (targetKey: string) => {
    const target = document.getElementById(targetKey);
    if (!target) return;

    const targetTop = target.getBoundingClientRect().top + window.scrollY - offsetTop;
    window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
    setOpen(false);
  };

  if (!enabled || resolvedItems.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-40",
        open ? "w-[min(18rem,calc(100vw-1.5rem))]" : "w-auto",
      )}
    >
      <div
        className={cn(
          "rounded-2xl border border-border bg-card/95 p-2 shadow-2xl backdrop-blur supports-backdrop-filter:bg-card/85",
          open ? "space-y-2" : "",
        )}
      >
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition hover:bg-accent hover:text-foreground"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={buttonLabel}
          title={buttonLabel}
        >
          <Navigation className="h-4 w-4" />
        </button>

        {open ? (
          <div className="space-y-2 p-1">
            {title ? (
              <p className="px-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                {title}
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              {resolvedItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="rounded-md border border-border px-2 py-1.5 text-xs hover:bg-accent"
                  onClick={() => jumpTo(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
