import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

type AdminStatCardProps = {
  label: string;
  value: string | number;
  icon?: ReactNode;
  color?: "default" | "green" | "blue" | "yellow" | "red" | "purple";
  description?: string;
};

const colorMap = {
  default: "text-foreground",
  green: "text-green-400",
  blue: "text-blue-400",
  yellow: "text-yellow-400",
  red: "text-red-400",
  purple: "text-purple-400",
};

export default function AdminStatCard({ label, value, icon, color = "default", description }: AdminStatCardProps) {
  return (
    <article className="rounded-md border border-border bg-card p-4 space-y-1">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        {icon && <div className="text-muted-foreground/50">{icon}</div>}
      </div>
      <p className={cn("text-2xl font-semibold", colorMap[color])}>{value}</p>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </article>
  );
}
