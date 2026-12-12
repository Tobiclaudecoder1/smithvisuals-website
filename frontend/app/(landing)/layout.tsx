import SvShell from "@/components/sv/shell";

export default function LandingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SvShell nav="page">{children}</SvShell>;
}
