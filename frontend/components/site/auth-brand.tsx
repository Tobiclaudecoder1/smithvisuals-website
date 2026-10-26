import Link from "next/link";
import { SITE_NAME } from "@/lib/brand-config";

export function AuthBrand({ eyebrow }: { eyebrow?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <Link
        href="/"
        aria-label="Zur Startseite"
        className="group inline-flex items-center gap-2.5 rounded-md"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-extrabold text-accent-foreground">
          {SITE_NAME.slice(0, 1).toUpperCase()}
        </span>
        <span className="flex flex-col leading-none">
          <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-primary">
            {SITE_NAME}
          </span>
          <span className="mt-1 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-accent">
            {eyebrow ?? ""}
          </span>
        </span>
      </Link>
      <div className="h-[3px] w-12 rounded-full bg-accent" aria-hidden />
    </div>
  );
}
