"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/navigation", label: "Menüpunkte" },
  { href: "/admin/navigation/navbar", label: "Navbar" },
  { href: "/admin/navigation/footer", label: "Footer" },
  { href: "/admin/categories", label: "Seitenkategorien" },
];

export default function NavigationTabs() {
  const pathname = usePathname();

  return (
    <div className="inline-flex flex-wrap rounded-md border border-border bg-card p-1">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            "rounded-lg px-4 py-2 text-sm font-medium transition",
            pathname === tab.href
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
