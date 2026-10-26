"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceRow, SlotRow } from "@/lib/appointments/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // Monday = 0
}

function formatDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

type DaySummary = {
  date: string;
  totalSlots: number;
  totalCapacity: number;
  totalBooked: number;
  cancelledOrBlocked: number;
  slots: SlotRow[];
};

export default function CalendarView() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [selectedService, setSelectedService] = useState<string>("all");
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [slots, setSlots] = useState<SlotRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<DaySummary | null>(null);

  useEffect(() => {
    fetch("/api/admin/services")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setServices(d.services);
      });
  }, []);

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    const from = formatDateStr(year, month, 1);
    const to = formatDateStr(year, month, getDaysInMonth(year, month));
    const params = new URLSearchParams({ from, to });
    if (selectedService !== "all") params.set("service_id", selectedService);

    try {
      const res = await fetch(`/api/admin/appointments/slots?${params}`);
      const data = await res.json();
      if (data.ok) setSlots(data.slots);
    } finally {
      setLoading(false);
    }
  }, [year, month, selectedService]);

  useEffect(() => {
    void (async () => {
      await fetchSlots();
    })();
  }, [fetchSlots]);

  // Build day summaries
  const dayMap = new Map<string, DaySummary>();
  for (const slot of slots) {
    const existing = dayMap.get(slot.date);
    if (existing) {
      existing.totalSlots++;
      existing.totalCapacity += slot.capacity;
      existing.totalBooked += slot.booked_count;
      if (slot.status === "cancelled" || slot.status === "blocked")
        existing.cancelledOrBlocked++;
      existing.slots.push(slot);
    } else {
      dayMap.set(slot.date, {
        date: slot.date,
        totalSlots: 1,
        totalCapacity: slot.capacity,
        totalBooked: slot.booked_count,
        cancelledOrBlocked:
          slot.status === "cancelled" || slot.status === "blocked" ? 1 : 0,
        slots: [slot],
      });
    }
  }

  function getDayColor(summary: DaySummary | undefined): string {
    if (!summary) return "";
    if (summary.cancelledOrBlocked === summary.totalSlots)
      return "bg-muted text-muted-foreground";
    const ratio = summary.totalBooked / summary.totalCapacity;
    if (ratio >= 1) return "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300";
    if (ratio > 0)
      return "bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-300";
    return "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300";
  }

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);
  const monthNames = [
    "Januar",
    "Februar",
    "März",
    "April",
    "Mai",
    "Juni",
    "Juli",
    "August",
    "September",
    "Oktober",
    "November",
    "Dezember",
  ];

  function prevMonth() {
    if (month === 0) {
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  }

  function nextMonth() {
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-2">
            <Label>Service</Label>
            <Select value={selectedService} onValueChange={setSelectedService}>
              <SelectTrigger className="w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle Services</SelectItem>
                {services.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={prevMonth}>
              &larr;
            </Button>
            <span className="min-w-[140px] text-center font-medium">
              {monthNames[month]} {year}
            </span>
            <Button variant="outline" size="sm" onClick={nextMonth}>
              &rarr;
            </Button>
          </div>
          {loading && (
            <span className="text-sm text-muted-foreground">Laden...</span>
          )}
        </div>
      </Card>

      <Card className="p-4">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
          {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>
        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="h-20" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = formatDateStr(year, month, day);
            const summary = dayMap.get(dateStr);
            return (
              <button
                key={day}
                onClick={() => summary && setSelectedDay(summary)}
                className={`flex h-20 flex-col items-start rounded-md border p-1.5 text-left text-xs transition-colors hover:border-foreground/30 ${getDayColor(summary)}`}
              >
                <span className="font-medium">{day}</span>
                {summary && (
                  <div className="mt-auto space-y-0.5">
                    <div>{summary.totalSlots} Slots</div>
                    <div>
                      {summary.totalBooked}/{summary.totalCapacity} gebucht
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-green-200 dark:bg-green-900" />
            Verfügbar
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-yellow-200 dark:bg-yellow-900" />
            Teilweise gebucht
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-red-200 dark:bg-red-900" />
            Voll
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-muted" />
            Gesperrt/Abgesagt
          </div>
        </div>
      </Card>

      {/* Day detail dialog */}
      <Dialog
        open={!!selectedDay}
        onOpenChange={(v) => !v && setSelectedDay(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {selectedDay?.date} &mdash; {selectedDay?.totalSlots} Slot(s)
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {selectedDay?.slots.map((slot) => (
              <Card key={slot.id} className="flex items-center justify-between p-3">
                <div>
                  <p className="text-sm font-medium">
                    {slot.start_time} - {slot.end_time}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {slot.booked_count}/{slot.capacity} gebucht
                  </p>
                </div>
                <Badge
                  variant={
                    slot.status === "available"
                      ? "default"
                      : slot.status === "blocked"
                        ? "secondary"
                        : "destructive"
                  }
                >
                  {slot.status}
                </Badge>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
