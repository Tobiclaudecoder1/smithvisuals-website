import UserDetailTabs from "@/components/admin/user-detail-tabs";
import Loading from "@/components/layout/loading";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getManagedUser } from "@/lib/admin/users";
import { getUserProfile } from "@/lib/profile/repository";
import Link from "next/link";
import { notFound } from "next/navigation";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Benutzer-Details | Admin" };

type AdminUserDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default function AdminUserDetailPage(props: AdminUserDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade User-Details..." animation="spinner" />
        </div>
      }
    >
      <AdminUserDetailContent {...props} />
    </Suspense>
  );
}

async function AdminUserDetailContent({ params }: AdminUserDetailPageProps) {
  noStore();
  await requireAdminAccess();

  const { id } = await params;
  const userId = id.trim();

  if (!userId) {
    notFound();
  }

  const user = await getManagedUser(userId);

  if (!user) {
    notFound();
  }

  const profile = await getUserProfile(userId);

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Admin
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">User Detail</h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/users"
            className="rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-accent"
          >
            Zurück
          </Link>
          <Link
            href={`/admin/users/roles?user=${encodeURIComponent(userId)}`}
            className="rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-accent"
          >
            Rolle bearbeiten
          </Link>
        </div>
      </div>

      <UserDetailTabs
        user={{
          id: user.id,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          lastSignInAt: user.lastSignInAt,
        }}
        profile={profile}
      />
    </main>
  );
}
