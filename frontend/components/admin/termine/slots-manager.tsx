"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceRow, SlotRow } from "@/lib/appointments/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default function SlotsManager() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [selectedService, setSelectedService] = useState<string>("");
  const [slots, setSlots] = useState<SlotRow[]>([]);
  const [loading, setLoading] = useState(false);

  // Date filter
  const [dateFrom, setDateFrom] = useState<Date | undefined>(new Date());
  const [dateTo, setDateTo] = useState<Date | undefined>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d;
  });

  // Bulk create state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkStartTime, setBulkStartTime] = useState("09:00");
  const [bulkEndTime, setBulkEndTime] = useState("17:00");
  const [bulkInterval, setBulkInterval] = useState("60");
  const [bulkCapacity, setBulkCapacity] = useState("1");
  const [bulkWeekday, setBulkWeekday] = useState("1"); // Monday
  const [bulkWeeks, setBulkWeeks] = useState("4");
  const [bulkCreating, setBulkCreating] = useState(false);

  useEffect(() => {
    fetch("/api/admin/services")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setServices(d.services);
      });
  }, []);

  const fetchSlots = useCallback(async () => {
    if (!selectedService) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ service_id: selectedService });
      if (dateFrom) params.set("from", formatDate(dateFrom));
      if (dateTo) params.set("to", formatDate(dateTo));
      const res = await fetch(`/api/admin/appointments/slots?${params}`);
      const data = await res.json();
      if (data.ok) setSlots(data.slots);
    } finally {
      setLoading(false);
    }
  }, [selectedService, dateFrom, dateTo]);

  useEffect(() => {
    if (selectedService) {
      void (async () => {
        await fetchSlots();
      })();
    }
  }, [selectedService, fetchSlots]);

  async function handleDeleteSlot(id: string) {
    if (!confirm("Slot löschen?")) return;
    await fetch(`/api/admin/appointments/slots/${id}`, { method: "DELETE" });
    fetchSlots();
  }

  async function handleBulkCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService) return;
    setBulkCreating(true);

    const interval = parseInt(bulkInterval);
    const capacity = parseInt(bulkCapacity);
    const weekday = parseInt(bulkWeekday);
    const weeks = parseInt(bulkWeeks);
    const [startH, startM] = bulkStartTime.split(":").map(Number);
    const [endH, endM] = bulkEndTime.split(":").map(Number);

    const slotsToCreate: {
      service_id: string;
      date: string;
      start_time: string;
      end_time: string;
      capacity: number;
      status: string;
    }[] = [];

    const today = new Date();
    for (let w = 0; w < weeks; w++) {
      const d = new Date(today);
      d.setDate(d.getDate() + ((weekday - d.getDay() + 7) % 7) + w * 7);
      if (d < today) d.setDate(d.getDate() + 7);

      const dateStr = formatDate(d);
      let currentH = startH;
      let currentM = startM;

      while (currentH * 60 + currentM + interval <= endH * 60 + endM) {
        const st = `${String(currentH).padStart(2, "0")}:${String(currentM).padStart(2, "0")}`;
        const nextMin = currentH * 60 + currentM + interval;
        const etH = Math.floor(nextMin / 60);
        const etM = nextMin % 60;
        const et = `${String(etH).padStart(2, "0")}:${String(etM).padStart(2, "0")}`;

        slotsToCreate.push({
          service_id: selectedService,
          date: dateStr,
          start_time: st,
          end_time: et,
          capacity,
          status: "available",
        });

        currentH = etH;
        currentM = etM;
      }
    }

    if (slotsToCreate.length > 0) {
      await fetch("/api/admin/appointments/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(slotsToCreate),
      });
    }

    setBulkCreating(false);
    setBulkOpen(false);
    fetchSlots();
  }

  const statusColor = (status: string) => {
    if (status === "available") return "default" as const;
    if (status === "blocked") return "secondary" as const;
    return "destructive" as const;
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <Label>Service</Label>
            <Select value={selectedService} onValueChange={setSelectedService}>
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Service wählen" />
              </SelectTrigger>
              <SelectContent>
                {services.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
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
                <Calendar
                  mode="single"
                  selected={dateFrom}
                  onSelect={setDateFrom}
                />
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
                <Calendar
                  mode="single"
                  selected={dateTo}
                  onSelect={setDateTo}
                />
              </PopoverContent>
            </Popover>
          </div>

          <Button onClick={fetchSlots} disabled={!selectedService}>
            Laden
          </Button>

          <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={!selectedService}>
                Bulk erstellen
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Slots im Bulk erstellen</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleBulkCreate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Startzeit</Label>
                    <Input
                      type="time"
                      value={bulkStartTime}
                      onChange={(e) => setBulkStartTime(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Endzeit</Label>
                    <Input
                      type="time"
                      value={bulkEndTime}
                      onChange={(e) => setBulkEndTime(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Intervall (Min)</Label>
                    <Input
                      type="number"
                      value={bulkInterval}
                      onChange={(e) => setBulkInterval(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Kapazität</Label>
                    <Input
                      type="number"
                      value={bulkCapacity}
                      onChange={(e) => setBulkCapacity(e.target.value)}
                      min={1}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Wochentag</Label>
                    <Select value={bulkWeekday} onValueChange={setBulkWeekday}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Montag</SelectItem>
                        <SelectItem value="2">Dienstag</SelectItem>
                        <SelectItem value="3">Mittwoch</SelectItem>
                        <SelectItem value="4">Donnerstag</SelectItem>
                        <SelectItem value="5">Freitag</SelectItem>
                        <SelectItem value="6">Samstag</SelectItem>
                        <SelectItem value="0">Sonntag</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Wochen</Label>
                    <Input
                      type="number"
                      value={bulkWeeks}
                      onChange={(e) => setBulkWeeks(e.target.value)}
                      min={1}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setBulkOpen(false)}
                  >
                    Abbrechen
                  </Button>
                  <Button type="submit" disabled={bulkCreating}>
                    {bulkCreating ? "Erstelle..." : "Erstellen"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </Card>

      {/* Slots table */}
      <Card className="p-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Laden...</p>
        ) : !selectedService ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Bitte einen Service auswählen.
          </p>
        ) : slots.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Keine Slots gefunden.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Datum</TableHead>
                <TableHead>Zeit</TableHead>
                <TableHead>Kapazität</TableHead>
                <TableHead>Gebucht</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {slots.map((slot) => (
                <TableRow key={slot.id}>
                  <TableCell>{slot.date}</TableCell>
                  <TableCell>
                    {slot.start_time} - {slot.end_time}
                  </TableCell>
                  <TableCell>{slot.capacity}</TableCell>
                  <TableCell>{slot.booked_count}</TableCell>
                  <TableCell>
                    <Badge variant={statusColor(slot.status)}>{slot.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteSlot(slot.id)}
                    >
                      Löschen
                    </Button>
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
