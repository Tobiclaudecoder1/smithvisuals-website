"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2, Sparkles } from "lucide-react";
import { useState, useTransition } from "react";

type AiSuggestButtonProps = {
  /** Server action that returns AI-generated text */
  generateAction: () => Promise<{ text: string; error: string | null }>;
  /** Called when AI returns text — consumer decides what to do with it */
  onResult: (text: string) => void;
  label?: string;
  className?: string;
  size?: "sm" | "default" | "lg" | "icon";
  variant?: "outline" | "ghost" | "default" | "secondary";
  disabled?: boolean;
};

export default function AiSuggestButton({
  generateAction,
  onResult,
  label = "KI Vorschlag",
  className,
  size = "sm",
  variant = "outline",
  disabled,
}: AiSuggestButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await generateAction();
      if (result.error) {
        setError(result.error);
        setTimeout(() => setError(null), 5000);
      } else if (result.text) {
        onResult(result.text);
      }
    });
  }

  return (
    <div className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleClick}
        disabled={isPending || disabled}
        className={cn(
          "gap-1 text-purple-400 border-purple-500/30 hover:bg-purple-500/10 hover:text-purple-300",
          className,
        )}
      >
        {isPending ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Sparkles className="h-3 w-3" />
        )}
        {label}
      </Button>
      {error && (
        <span className="text-xs text-red-400 max-w-[200px] truncate">
          {error}
        </span>
      )}
    </div>
  );
}
