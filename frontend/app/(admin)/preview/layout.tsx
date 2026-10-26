import { Suspense } from "react";

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
