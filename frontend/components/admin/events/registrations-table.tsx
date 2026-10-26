"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EventRegistrationRow, EventRow } from "@/lib/events/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle,
  ChevronDown,
  Clock,
  Download,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

type Props = {
  eventId: string;
};

const ROLE_LABELS: Record<string, string> = {
  participant: "Teilnehmer",
  spectator: "Zuschauer",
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

const PAYMENT_LABELS: Record<string, string> = {
  free: "Kostenlos",
  pending: "Ausstehend",
  paid: "Bezahlt",
  refunded: "Erstattet",
};

const PAYMENT_COLORS: Record<string, string> = {
  free: "text-muted-foreground",
  pending: "text-yellow-400",
  paid: "text-green-400",
  refunded: "text-purple-400",
};

type Toast = {
  id: number;
  type: "success" | "error";
  message: string;
};

let toastCounter = 0;

export default function RegistrationsTable({ eventId }: Props) {
  const [isPending, startTransition] = useTransition();
  const [registrations, setRegistrations] = useState<EventRegistrationRow[]>([]);
  const [event, setEvent] = useState<EventRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: "success" | "error", message: string) => {
    const id = ++toastCounter;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [regRes, eventRes] = await Promise.all([
        fetch(`/api/admin/events/${eventId}/registrations`),
        fetch(`/api/admin/events/${eventId}`),
      ]);
      if (!regRes.ok) throw new Error("Fehler beim Laden der Anmeldungen");
      const regData = await regRes.json();
      setRegistrations(Array.isArray(regData) ? regData : (regData.registrations ?? []));
      if (eventRes.ok) {
        const eventData = await eventRes.json();
        setEvent(eventData.event ?? eventData);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    // Run the fetch inside an async IIFE so its setState calls only execute in
    // the awaited continuation, never synchronously in the effect body.
    void (async () => {
      await fetchData();
    })();
  }, [fetchData]);

  // ---- Filtering ----
  const filtered = useMemo(() => {
    return registrations.filter((r) => {
      if (roleFilter !== "all" && r.role !== roleFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [registrations, roleFilter, statusFilter, searchQuery]);

  // ---- Counts ----
  const counts = useMemo(() => {
    const byRole: Record<string, number> = { all: registrations.length };
    const byStatus: Record<string, number> = {};
    for (const r of registrations) {
      byRole[r.role] = (byRole[r.role] ?? 0) + 1;
      byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    }
    return { byRole, byStatus };
  }, [registrations]);

  // ---- Actions ----
  function updateStatus(id: string, status: string, successMsg: string) {
    setError(null);
    setCancelConfirmId(null);
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/admin/events/${eventId}/registrations/${id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
          },
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Fehler beim Aktualisieren");
        }
        await fetchData();
        addToast("success", successMsg);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Unbekannter Fehler";
        setError(msg);
        addToast("error", msg);
      }
    });
  }

  function handleDelete(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/admin/events/${eventId}/registrations/${id}`,
          { method: "DELETE" },
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Fehler beim Löschen");
        }
        setDeleteConfirmId(null);
        await fetchData();
        addToast("success", "Anmeldung gelöscht.");
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Unbekannter Fehler";
        setError(msg);
        addToast("error", msg);
      }
    });
  }

  // ---- CSV Export ----
  function handleExportCsv() {
    if (filtered.length === 0) return;
    const allKeys = new Set<string>();
    filtered.forEach((r) => {
      if (r.form_data && typeof r.form_data === "object") {
        Object.keys(r.form_data as Record<string, unknown>).forEach((k) => allKeys.add(k));
      }
    });
    const extraKeys = Array.from(allKeys);
    const headers = ["Name", "E-Mail", "Rolle", "Status", "Zahlung", "Angemeldet am", ...extraKeys];
    const escape = (v: unknown) => {
      const s = String(v ?? "");
      return s.includes(",") || s.includes('"') || s.includes("\n")
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const rows = filtered.map((r) => {
      const fd = (r.form_data ?? {}) as Record<string, unknown>;
      return [
        r.name,
        r.email,
        ROLE_LABELS[r.role] ?? r.role,
        STATUS_LABELS[r.status] ?? r.status,
        PAYMENT_LABELS[r.payment_status] ?? r.payment_status,
        new Date(r.created_at).toLocaleDateString("de-DE"),
        ...extraKeys.map((k) => fd[k] ?? ""),
      ].map(escape).join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `anmeldungen-${eventId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        <div className="flex min-h-[30vh] items-center justify-center text-muted-foreground">
          Lade Anmeldungen...
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={`/admin/events/${eventId}`}
              className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              Zurück zum Event
            </Link>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Anmeldungen
            </p>
            <h1 className="mt-1 text-2xl font-semibold">
              {event?.name ?? "Event"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Verwalte die Anmeldungen für dieses Event.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              title="Als CSV exportieren"
            >
              <Download className="mr-2 h-4 w-4" />
              CSV exportieren
            </Button>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
          <button className="ml-auto" onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Stats */}
      <section className="mt-6 grid gap-4 md:grid-cols-4">
        {[
          { label: "Gesamt", count: counts.byRole.all ?? 0, color: "" },
          {
            label: "Teilnehmer",
            count: counts.byRole.participant ?? 0,
            color: "text-blue-400",
          },
          {
            label: "Zuschauer",
            count: counts.byRole.spectator ?? 0,
            color: "text-purple-400",
          },
          {
            label: "Bestätigt",
            count: counts.byStatus.confirmed ?? 0,
            color: "text-green-400",
          },
        ].map((stat) => (
          <article
            key={stat.label}
            className="rounded-md border border-border bg-card p-4"
          >
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {stat.label}
            </p>
            <p className={cn("mt-2 text-2xl font-semibold", stat.color)}>
              {stat.count}
            </p>
          </article>
        ))}
      </section>

      {/* Filters */}
      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Name oder E-Mail suchen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <SelectFilter
            value={roleFilter}
            onChange={setRoleFilter}
            options={[
              { value: "all", label: `Alle Rollen (${counts.byRole.all ?? 0})` },
              {
                value: "participant",
                label: `Teilnehmer (${counts.byRole.participant ?? 0})`,
              },
              {
                value: "spectator",
                label: `Zuschauer (${counts.byRole.spectator ?? 0})`,
              },
            ]}
          />

          <SelectFilter
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "Alle Status" },
              ...Object.entries(STATUS_LABELS).map(([k, v]) => ({
                value: k,
                label: `${v} (${counts.byStatus[k] ?? 0})`,
              })),
            ]}
          />
        </div>
      </section>

      {/* Table */}
      <section className="mt-6 rounded-md border border-border bg-card">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto mb-4 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-muted-foreground">
              {registrations.length === 0
                ? "Noch keine Anmeldungen für dieses Event."
                : "Keine Anmeldungen zu diesen Filtern gefunden."}
            </p>
            {registrations.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground/70">
                Filter zurücksetzen, um alle Anmeldungen anzuzeigen.
              </p>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>E-Mail</TableHead>
                <TableHead>Rolle</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Zahlung</TableHead>
                <TableHead>Angemeldet am</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((reg) => {
                const hasFormData =
                  reg.form_data &&
                  typeof reg.form_data === "object" &&
                  Object.keys(reg.form_data).length > 0;
                const isExpanded = expandedId === reg.id;

                return (
                <>
                <TableRow key={reg.id}>
                  <TableCell className="font-medium">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5">
                        {reg.name}
                        {hasFormData && (
                          <button
                            onClick={() =>
                              setExpandedId(isExpanded ? null : reg.id)
                            }
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            title="Anmeldedetails anzeigen"
                          >
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 transition-transform",
                                isExpanded && "rotate-180",
                              )}
                            />
                          </button>
                        )}
                      </div>
                      {hasFormData && (
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(reg.form_data as Record<string, unknown>)
                            .slice(0, 2)
                            .map(([key, val]) => (
                              <span
                                key={key}
                                className="inline-flex items-center rounded-md border border-border/60 bg-muted/50 px-1.5 py-0.5 text-xs text-muted-foreground"
                                title={key}
                              >
                                {String(val ?? "-")}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {reg.email}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        reg.role === "participant"
                          ? "border-blue-500/30 text-blue-400"
                          : "border-purple-500/30 text-purple-400",
                      )}
                    >
                      {reg.role === "participant" ? (
                        <Users className="mr-1 h-3 w-3" />
                      ) : (
                        <UserCheck className="mr-1 h-3 w-3" />
                      )}
                      {ROLE_LABELS[reg.role]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={STATUS_COLORS[reg.status]}>
                      {STATUS_LABELS[reg.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "text-sm",
                        PAYMENT_COLORS[reg.payment_status],
                      )}
                    >
                      {PAYMENT_LABELS[reg.payment_status]}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(reg.created_at).toLocaleDateString("de-DE", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {/* Confirm button — hidden when already confirmed */}
                      {reg.status !== "confirmed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-green-400 hover:text-green-300"
                          title={
                            reg.status === "waitlist"
                              ? "Warteliste: Bestätigen"
                              : "Bestätigen"
                          }
                          onClick={() =>
                            updateStatus(
                              reg.id,
                              "confirmed",
                              `${reg.name} bestätigt.`,
                            )
                          }
                          disabled={isPending}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}

                      {/* Inline cancel confirmation */}
                      {reg.status !== "cancelled" && (
                        cancelConfirmId === reg.id ? (
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-7 text-xs"
                              onClick={() =>
                                updateStatus(
                                  reg.id,
                                  "cancelled",
                                  `${reg.name} storniert.`,
                                )
                              }
                              disabled={isPending}
                            >
                              Ja, stornieren
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() => setCancelConfirmId(null)}
                            >
                              Nein
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                            title="Stornieren"
                            onClick={() => setCancelConfirmId(reg.id)}
                            disabled={isPending}
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        )
                      )}

                      {/* Waitlist button — hidden when already on waitlist */}
                      {reg.status !== "waitlist" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-yellow-400 hover:text-yellow-300"
                          title="Auf Warteliste setzen"
                          onClick={() =>
                            updateStatus(
                              reg.id,
                              "waitlist",
                              `${reg.name} auf Warteliste gesetzt.`,
                            )
                          }
                          disabled={isPending}
                        >
                          <Clock className="h-4 w-4" />
                        </Button>
                      )}

                      {/* Delete confirmation */}
                      {deleteConfirmId === reg.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 text-xs"
                            onClick={() => handleDelete(reg.id)}
                            disabled={isPending}
                          >
                            Ja
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            Nein
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-red-400"
                          title="Löschen"
                          onClick={() => {
                            setCancelConfirmId(null);
                            setDeleteConfirmId(reg.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                {isExpanded && hasFormData && (
                  <TableRow key={`${reg.id}-details`} className="bg-muted/30">
                    <TableCell colSpan={7} className="py-3 px-4">
                      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                        Anmeldedetails
                      </div>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                        {Object.entries(reg.form_data as Record<string, unknown>).map(
                          ([key, val]) => (
                            <div key={key}>
                              <dt className="text-xs text-muted-foreground">{key}</dt>
                              <dd className="text-sm font-medium">
                                {val === "true"
                                  ? "Ja"
                                  : val === "false"
                                    ? "Nein"
                                    : String(val ?? "-")}
                              </dd>
                            </div>
                          ),
                        )}
                      </dl>
                    </TableCell>
                  </TableRow>
                )}
                </>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>

      {/* Toast notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "flex items-center gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg transition-all",
              toast.type === "success"
                ? "border-green-500/30 bg-green-500/10 text-green-400"
                : "border-red-500/30 bg-red-500/10 text-red-400",
            )}
          >
            {toast.type === "success" ? (
              <CheckCircle className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            {toast.message}
          </div>
        ))}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------

function SelectFilter({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-md border border-border bg-background py-2 pl-3 pr-8 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
