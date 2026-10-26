"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EventRegistrationRow, EventWithDetails } from "@/lib/events/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ChevronRight,
  MapPin,
  Pencil,
  Star,
  Users,
} from "lucide-react";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";

type Props = {
  params: Promise<{ id: string }>;
};

const STATUS_LABELS: Record<string, string> = {
  registered: "Angemeldet",
  confirmed: "Bestätigt",
  cancelled: "Storniert",
  waitlist: "Warteliste",
};

const STATUS_COLORS: Record<string, string> = {
  registered: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  confirmed: "bg-green-500/10 text-green-400 border-green-500/30",
  cancelled: "bg-red-500/10 text-red-400 border-red-500/30",
  waitlist: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
};

const ROLE_LABELS: Record<string, string> = {
  participant: "Teilnehmer",
  spectator: "Zuschauer",
};

export default function AdminEventDetailPanel({ params }: Props) {
  const { id } = use(params);

  const [event, setEvent] = useState<EventWithDetails | null>(null);
  const [registrations, setRegistrations] = useState<EventRegistrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [eventRes, regRes] = await Promise.all([
          fetch(`/api/admin/events/${id}`),
          fetch(`/api/admin/events/${id}/registrations`),
        ]);

        if (!eventRes.ok) throw new Error("Fehler beim Laden des Events");
        const eventData = await eventRes.json();
        if (cancelled) return;
        setEvent(eventData.event ?? null);

        if (regRes.ok) {
          const regData = await regRes.json();
          if (cancelled) return;
          setRegistrations(regData.registrations ?? []);
        }
      } catch (e: unknown) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const stats = useMemo(() => {
    const total = registrations.length;
    const confirmed = registrations.filter((r) => r.status === "confirmed").length;
    const pending = registrations.filter((r) => r.status === "registered").length;
    const cancelled = registrations.filter((r) => r.status === "cancelled").length;
    const waitlist = registrations.filter((r) => r.status === "waitlist").length;
    return { total, confirmed, pending, cancelled, waitlist };
  }, [registrations]);

  const recentRegistrations = useMemo(
    () => [...registrations].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
    [registrations],
  );

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        <div className="flex min-h-[30vh] items-center justify-center text-muted-foreground">
          Lade Event...
        </div>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error ?? "Event nicht gefunden"}
        </div>
        <div className="mt-4">
          <Link href="/admin/events">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Zurück zu Events
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/admin/events" className="hover:text-foreground">
          Events
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground">{event.name}</span>
      </nav>

      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/admin/events"
              className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              Zurück zu Events
            </Link>
            <h1 className="mt-1 text-2xl font-semibold">{event.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {event.event_date && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  {new Date(event.event_date).toLocaleDateString("de-DE", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                  {event.event_time && (
                    <span>{event.event_time.slice(0, 5)} Uhr</span>
                  )}
                </div>
              )}
              {event.location && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  {event.location}
                </div>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {event.is_active ? (
                <Badge className="bg-green-500/10 text-green-400 border-green-500/30">
                  Aktiv
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  Inaktiv
                </Badge>
              )}
              {event.is_featured && (
                <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/30">
                  <Star className="mr-1 h-3 w-3" />
                  Featured
                </Badge>
              )}
              {event.registration_open && (
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/30">
                  Anmeldung offen
                </Badge>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/events?edit=${id}`}>
              <Button variant="outline" size="sm">
                <Pencil className="mr-2 h-4 w-4" />
                Bearbeiten
              </Button>
            </Link>
            <Link href={`/admin/events/${id}/registrations`}>
              <Button size="sm">
                <Users className="mr-2 h-4 w-4" />
                Anmeldungen
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-6 grid gap-4 md:grid-cols-5">
        {[
          { label: "Gesamt", count: stats.total, color: "" },
          { label: "Bestätigt", count: stats.confirmed, color: "text-green-400" },
          { label: "Ausstehend", count: stats.pending, color: "text-blue-400" },
          { label: "Storniert", count: stats.cancelled, color: "text-red-400" },
          { label: "Warteliste", count: stats.waitlist, color: "text-yellow-400" },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                {stat.label}
              </p>
              <p className={cn("mt-2 text-2xl font-semibold", stat.color)}>
                {stat.count}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Recent Registrations Preview */}
      <section className="mt-6 rounded-md border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-sm font-semibold">Letzte Anmeldungen</h2>
          <Link
            href={`/admin/events/${id}/registrations`}
            className="text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            Alle Anmeldungen anzeigen
          </Link>
        </div>

        {recentRegistrations.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Noch keine Anmeldungen für dieses Event.
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>E-Mail</TableHead>
                  <TableHead>Rolle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Datum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRegistrations.map((reg) => (
                  <TableRow key={reg.id}>
                    <TableCell className="font-medium">{reg.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {reg.email}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {ROLE_LABELS[reg.role] ?? reg.role}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_COLORS[reg.status]}>
                        {STATUS_LABELS[reg.status] ?? reg.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(reg.created_at).toLocaleDateString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="border-t border-border px-6 py-3 text-center">
              <Link
                href={`/admin/events/${id}/registrations`}
                className="text-sm text-muted-foreground hover:text-foreground hover:underline"
              >
                Alle {registrations.length} Anmeldungen anzeigen
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
