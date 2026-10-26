"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceRow, BookingRow, SlotRow } from "@/lib/appointments/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

type BookingWithSlot = BookingRow & { slot?: SlotRow };

const STATUS_OPTIONS = ["pending", "confirmed", "cancelled", "no_show", "completed"] as const;

const statusVariant = (s: string) => {
  switch (s) {
    case "confirmed":
      return "default" as const;
    case "completed":
      return "default" as const;
    case "pending":
      return "secondary" as const;
    case "cancelled":
      return "destructive" as const;
    case "no_show":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
};

export default function BookingsTable() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [bookings, setBookings] = useState<BookingWithSlot[]>([]);
  const [loading, setLoading] = useState(false);

  const [filterService, setFilterService] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();

  useEffect(() => {
    fetch("/api/admin/services")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setServices(d.services);
      });
  }, []);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterService !== "all") params.set("service_id", filterService);
    if (filterStatus !== "all") params.set("status", filterStatus);
    if (dateFrom) params.set("date_from", formatDate(dateFrom));
    if (dateTo) params.set("date_to", formatDate(dateTo));

    try {
      const res = await fetch(`/api/admin/appointments/bookings?${params}`);
      const data = await res.json();
      if (data.ok) setBookings(data.bookings);
    } finally {
      setLoading(false);
    }
  }, [filterService, filterStatus, dateFrom, dateTo]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filterService !== "all") params.set("service_id", filterService);
    if (filterStatus !== "all") params.set("status", filterStatus);
    if (dateFrom) params.set("date_from", formatDate(dateFrom));
    if (dateTo) params.set("date_to", formatDate(dateTo));
    void (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/appointments/bookings?${params}`);
        const data = await res.json();
        if (!cancelled && data.ok) setBookings(data.bookings);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filterService, filterStatus, dateFrom, dateTo]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/admin/appointments/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchBookings();
  }

  async function handleDelete(id: string) {
    if (!confirm("Buchung löschen?")) return;
    await fetch(`/api/admin/appointments/bookings/${id}`, { method: "DELETE" });
    fetchBookings();
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <Label>Service</Label>
            <Select value={filterService} onValueChange={setFilterService}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle</SelectItem>
                {services.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Von</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[140px]">
                  {dateFrom ? formatDate(dateFrom) : "Datum"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>Bis</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[140px]">
                  {dateTo ? formatDate(dateTo) : "Datum"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={dateTo} onSelect={setDateTo} />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </Card>

      {/* Bookings table */}
      <Card className="p-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Laden...</p>
        ) : bookings.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Keine Buchungen gefunden.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Datum</TableHead>
                <TableHead>Zeit</TableHead>
                <TableHead>Name/E-Mail</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notizen</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>{b.slot?.date ?? "-"}</TableCell>
                  <TableCell>
                    {b.slot
                      ? `${b.slot.start_time} - ${b.slot.end_time}`
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">
                        {b.guest_name ?? b.user_id ?? "-"}
                      </p>
                      {b.guest_email && (
                        <p className="text-xs text-muted-foreground">
                          {b.guest_email}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(b.status)}>{b.status}</Badge>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                    {b.notes ?? "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      {b.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateStatus(b.id, "confirmed")}
                        >
                          Bestätigen
                        </Button>
                      )}
                      {(b.status === "pending" || b.status === "confirmed") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateStatus(b.id, "cancelled")}
                        >
                          Absagen
                        </Button>
                      )}
                      {b.status === "confirmed" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateStatus(b.id, "no_show")}
                          >
                            No-Show
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateStatus(b.id, "completed")}
                          >
                            Abgeschlossen
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(b.id)}
                      >
                        Löschen
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
