import SvShell from "@/components/sv/shell";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SvShell>{children}</SvShell>;
}
