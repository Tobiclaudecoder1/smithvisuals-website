"use client";

import SmartLink from "@/components/ui/smart-link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

type SettingsPageHeaderProps = {
  title: string;
  description: string;
  icon?: ReactNode;
};

export default function SettingsPageHeader({
  title,
  description,
  icon,
}: SettingsPageHeaderProps) {
  return (
    <section className="rounded-md border border-border bg-card p-6">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <SmartLink href="/admin/settings/modules" className="hover:text-foreground transition-colors">
          Einstellungen
        </SmartLink>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">{title}</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        {icon ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            {icon}
          </div>
        ) : null}
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
    </section>
  );
}
