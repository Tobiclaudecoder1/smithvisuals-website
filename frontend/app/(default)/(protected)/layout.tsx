import Loading from "@/components/layout/loading";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { redirect } from "next/navigation";
import { Suspense } from "react";

// Protected pages require auth — never statically prerender
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Checking access..." animation="spinner" />
        </div>
      }
    >
      <ProtectedContent>{children}</ProtectedContent>
    </Suspense>
  );
}

async function ProtectedContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }
  return <>{children}</>;
}
