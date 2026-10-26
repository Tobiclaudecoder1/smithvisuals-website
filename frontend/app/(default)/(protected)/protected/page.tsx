import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contactRequests } from "@/lib/db/schema/contact";
import { extractUserRole, getCurrentUser } from "@/lib/admin/require-admin";
import { getUserProfile } from "@/lib/profile/repository";
import Loading from "@/components/layout/loading";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Suspense } from "react";
import {
  LayoutDashboard,
  Users,
  FileText,
  BarChart2,
  ShieldCheck,
  User,
  MessageSquare,
  ArrowRight,
  Calendar,
  BookOpen,
  Settings,
} from "lucide-react";

export default function ProtectedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loading label="Lade..." animation="spinner" />
        </div>
      }
    >
      <ProtectedContent />
    </Suspense>
  );
}

async function ProtectedContent() {
  const user = await getCurrentUser();

  if (!user) return null;

  const isAdmin = extractUserRole(user) === "admin";
  const email = user.email ?? undefined;
  const userId = user.id;
  const fullName = user.name || undefined;

  if (isAdmin) {
    return <AdminWelcome email={email} name={fullName} />;
  }

  return (
    <UserDashboard userId={userId} email={email} name={fullName} />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin View
// ─────────────────────────────────────────────────────────────────────────────

const ADMIN_QUICK_LINKS = [
  { label: "Dashboard",    href: "/admin",                     icon: LayoutDashboard },
  { label: "Analytics",   href: "/admin/analytics",            icon: BarChart2 },
  { label: "Page Builder",href: "/admin/pagebuilder",          icon: FileText },
  { label: "Nutzer",      href: "/admin/users",                icon: Users },
  { label: "Kontakt",     href: "/admin/contact",              icon: MessageSquare },
  { label: "Blog",        href: "/admin/blog",                 icon: BookOpen },
  { label: "Events",      href: "/admin/events",               icon: Calendar },
  { label: "Einstellungen",href: "/admin/settings",            icon: Settings },
];

function AdminWelcome({
  email,
  name,
}: {
  email?: string;
  name?: string;
}) {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 md:px-6 md:py-14">
      {/* Welcome header */}
      <section className="mb-8 rounded-2xl border border-border bg-card p-6 md:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <Badge variant="secondary" className="text-xs uppercase tracking-widest">
                Admin
              </Badge>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              Willkommen zurück{name ? `, ${name.split(" ")[0]}` : ""}!
            </h1>
            {email && (
              <p className="mt-1 text-sm text-muted-foreground">{email}</p>
            )}
          </div>
          <Button asChild size="lg" className="shrink-0">
            <Link href="/admin">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Admin Dashboard
            </Link>
          </Button>
        </div>
      </section>

      {/* Quick links grid */}
      <section>
        <h2 className="mb-4 text-sm font-medium uppercase tracking-widest text-muted-foreground">
          Schnellzugriff
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ADMIN_QUICK_LINKS.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background group-hover:border-primary/30">
                <Icon className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
              </span>
              <span className="text-sm font-medium">{label}</span>
            </Link>
          ))}
        </div>
      </section>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// User View — Mini Dashboard
// ─────────────────────────────────────────────────────────────────────────────

async function UserDashboard({
  userId,
  email,
  name,
}: {
  userId?: string;
  email?: string;
  name?: string;
}) {
  if (!userId) return null;

  const [profile, contactResult] = await Promise.all([
    // Own profile only — the WHERE is the session's user id (was RLS).
    getUserProfile(userId),
    // Own tickets only (was RLS contact_requests_owner_read).
    db
      .select({ value: count() })
      .from(contactRequests)
      .where(
        and(eq(contactRequests.userId, userId), ne(contactRequests.status, "closed")),
      ),
  ]);
  const openContacts = contactResult[0]?.value ?? 0;

  const displayName =
    profile?.full_name ?? name ?? email ?? "Nutzer";

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 md:px-6 md:py-14">
      {/* Welcome header */}
      <section className="mb-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <Badge variant="outline" className="text-xs uppercase tracking-widest">
                Mein Bereich
              </Badge>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              Hallo{profile?.full_name ?? name ? `, ${(profile?.full_name ?? name)!.split(" ")[0]}` : ""}!
            </h1>
            {email && (
              <p className="mt-1 text-sm text-muted-foreground">{email}</p>
            )}
          </div>
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/my-profile">
              Vollständiges Profil
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Stats row */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Offene Anfragen
            </CardDescription>
            <CardTitle className="text-2xl">{openContacts}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Aktive Tickets</p>
          </CardContent>
        </Card>

        {profile && (
          <Card className="col-span-2 sm:col-span-1">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                Profil
              </CardDescription>
              <CardTitle className="truncate text-lg">{displayName}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                {[profile.city, profile.country].filter(Boolean).join(", ") ||
                  "Profil angelegt"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* CTA if no profile yet */}
      {!profile && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <User className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Dein Profil ist noch nicht vollständig ausgefüllt.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/my-profile">Profil vervollständigen</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
