// Legal pages read from Postgres at request time — skip static prerendering.
export const dynamic = "force-dynamic";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
