import SmithSiteShell from "@/components/smith/site-shell";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SmithSiteShell>{children}</SmithSiteShell>;
}
