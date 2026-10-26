"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Loading from "@/components/layout/loading";
import { cn } from "@/lib/utils";

type Slot = {
  id: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
};

type SlotPickerProps = {
  serviceSlug: string;
  selectedSlot: Slot | null;
  onSlotSelect: (slot: Slot) => void;
};

function formatTime(isoString: string) {
  const date = new Date(isoString);
  return date.toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toDateString(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function SlotPicker({
  serviceSlug,
  selectedSlot,
  onSlotSelect,
}: SlotPickerProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSlots = useCallback(
    async (date: Date) => {
      setLoading(true);
      setError(null);
      setSlots([]);

      const dateStr = toDateString(date);
      const from = `${dateStr}T00:00:00`;
      const to = `${dateStr}T23:59:59`;

      try {
        const res = await fetch(
          `/api/public/services/${serviceSlug}/slots?from=${from}&to=${to}`,
        );

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(
            body.error ?? "Fehler beim Laden der Zeitfenster.",
          );
        }

        const payload = (await res.json()) as { data?: Slot[] };
        setSlots(payload.data ?? []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Fehler beim Laden der Zeitfenster.",
        );
      } finally {
        setLoading(false);
      }
    },
    [serviceSlug],
  );

  useEffect(() => {
    if (selectedDate) {
      void (async () => {
        await fetchSlots(selectedDate);
      })();
    }
  }, [selectedDate, fetchSlots]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Datum wählen</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => setSelectedDate(date ?? undefined)}
            disabled={{ before: today }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Verfügbare Zeiten</CardTitle>
        </CardHeader>
        <CardContent>
          {!selectedDate && (
            <p className="text-sm text-muted-foreground">
              Bitte wähle zunächst ein Datum aus.
            </p>
          )}

          {selectedDate && loading && (
            <div className="flex justify-center py-8">
              <Loading label="Lade Zeitfenster..." animation="spinner" />
            </div>
          )}

          {selectedDate && !loading && error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {selectedDate && !loading && !error && slots.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Keine verfügbaren Zeitfenster an diesem Tag.
            </p>
          )}

          {selectedDate && !loading && !error && slots.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {slots.map((slot) => {
                const isSelected = selectedSlot?.id === slot.id;
                const spotsLeft = slot.capacity - slot.booked_count;

                return (
                  <Button
                    key={slot.id}
                    variant={isSelected ? "default" : "outline"}
                    className={cn(
                      "flex h-auto flex-col gap-0.5 py-2",
                      isSelected && "ring-2 ring-primary ring-offset-2",
                    )}
                    onClick={() => onSlotSelect(slot)}
                  >
                    <span className="text-sm font-medium">
                      {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                    </span>
                    {spotsLeft <= 3 && (
                      <span className="text-[10px] opacity-70">
                        Noch {spotsLeft} {spotsLeft === 1 ? "Platz" : "Plätze"}
                      </span>
                    )}
                  </Button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
