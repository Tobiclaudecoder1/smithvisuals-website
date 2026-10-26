"use client";

import { useState } from "react";
import type { ServiceRow } from "@/lib/appointments/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type ServiceFormProps = {
  service?: ServiceRow | null;
  onSaved: () => void;
  trigger: React.ReactNode;
};

export default function ServiceForm({ service, onSaved, trigger }: ServiceFormProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState(service?.name ?? "");
  const [slug, setSlug] = useState(service?.slug ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [durationMinutes, setDurationMinutes] = useState(
    String(service?.duration_minutes ?? 60),
  );
  const [priceCents, setPriceCents] = useState(
    service?.price_cents != null ? String(service.price_cents) : "",
  );
  const [location, setLocation] = useState(service?.location ?? "");
  const [authRequirement, setAuthRequirement] = useState<string>(
    service?.auth_requirement ?? "none",
  );
  const [bookingNumberRequired, setBookingNumberRequired] = useState(
    service?.booking_number_required ?? false,
  );
  const [maxPerSlot, setMaxPerSlot] = useState(String(service?.max_per_slot ?? 1));
  const [active, setActive] = useState(service?.active ?? true);

  function resetForm() {
    setName(service?.name ?? "");
    setSlug(service?.slug ?? "");
    setDescription(service?.description ?? "");
    setDurationMinutes(String(service?.duration_minutes ?? 60));
    setPriceCents(service?.price_cents != null ? String(service.price_cents) : "");
    setLocation(service?.location ?? "");
    setAuthRequirement(service?.auth_requirement ?? "none");
    setBookingNumberRequired(service?.booking_number_required ?? false);
    setMaxPerSlot(String(service?.max_per_slot ?? 1));
    setActive(service?.active ?? true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const payload = {
      name,
      slug,
      description: description || null,
      duration_minutes: parseInt(durationMinutes) || 60,
      price_cents: priceCents ? parseInt(priceCents) : null,
      location: location || null,
      auth_requirement: authRequirement,
      booking_number_required: bookingNumberRequired,
      max_per_slot: parseInt(maxPerSlot) || 1,
      active,
    };

    try {
      const url = service
        ? `/api/admin/services/${service.id}`
        : "/api/admin/services";
      const method = service ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setOpen(false);
        onSaved();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) resetForm();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{service ? "Service bearbeiten" : "Neuer Service"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="svc-name">Name</Label>
            <Input
              id="svc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="svc-slug">Slug</Label>
            <Input
              id="svc-slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="svc-desc">Beschreibung</Label>
            <Textarea
              id="svc-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="svc-duration">Dauer (Min)</Label>
              <Input
                id="svc-duration"
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="svc-price">Preis (Cent)</Label>
              <Input
                id="svc-price"
                type="number"
                value={priceCents}
                onChange={(e) => setPriceCents(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="svc-location">Ort</Label>
            <Input
              id="svc-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Optional"
            />
          </div>
          <div className="space-y-2">
            <Label>Auth Requirement</Label>
            <Select value={authRequirement} onValueChange={setAuthRequirement}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {/* These values are what app/api/public/bookings/route.ts
                    branches on. Anything else stores an auth mode nothing
                    enforces — i.e. an open service. */}
                <SelectItem value="none">Keine</SelectItem>
                <SelectItem value="registered_users">Login erforderlich</SelectItem>
                <SelectItem value="key_only">Invite Key</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={bookingNumberRequired}
              onCheckedChange={setBookingNumberRequired}
            />
            <Label>Buchungsnummer erforderlich</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="svc-max">Max pro Slot</Label>
            <Input
              id="svc-max"
              type="number"
              value={maxPerSlot}
              onChange={(e) => setMaxPerSlot(e.target.value)}
              min={1}
            />
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={active} onCheckedChange={setActive} />
            <Label>Aktiv</Label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Abbrechen
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Speichern..." : "Speichern"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
