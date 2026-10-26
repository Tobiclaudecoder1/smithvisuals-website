"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAX_QUANTITY } from "./types";

type Props = {
  value: number;
  onChange: (value: number) => void;
  /** Obergrenze (Bestand); nie über MAX_QUANTITY. */
  max?: number;
  disabled?: boolean;
  /** Für Screenreader: „Menge – Produktname". */
  label?: string;
  className?: string;
};

export default function QuantityPicker({
  value,
  onChange,
  max = MAX_QUANTITY,
  disabled = false,
  label = "Menge",
  className,
}: Props) {
  const upper = Math.min(Math.max(max, 1), MAX_QUANTITY);
  const clamp = (n: number) => Math.min(Math.max(Math.trunc(n) || 1, 1), upper);

  return (
    <div
      className={cn(
        "inline-flex items-center overflow-hidden rounded-md border border-input bg-background",
        disabled && "opacity-50",
        className,
      )}
    >
      <button
        type="button"
        aria-label={`${label} verringern`}
        disabled={disabled || value <= 1}
        onClick={() => onChange(clamp(value - 1))}
        className="flex size-9 items-center justify-center text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={upper}
        step={1}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        className="h-9 w-14 border-x border-input bg-transparent text-center text-sm tabular-nums outline-hidden focus-visible:ring-1 focus-visible:ring-ring [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label={`${label} erhöhen`}
        disabled={disabled || value >= upper}
        onClick={() => onChange(clamp(value + 1))}
        className="flex size-9 items-center justify-center text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
