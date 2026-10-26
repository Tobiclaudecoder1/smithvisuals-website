"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type BookingFormProps = {
  serviceId: string;
  serviceName: string;
  slotId: string;
  slotLabel: string;
  authRequirement: string;
  bookingNumberRequired: boolean;
  isAuthenticated: boolean;
  onSuccess: () => void;
  onBack: () => void;
};

export default function BookingForm({
  serviceId,
  serviceName,
  slotId,
  slotLabel,
  authRequirement,
  bookingNumberRequired,
  isAuthenticated,
  onSuccess,
  onBack,
}: BookingFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [inviteKey, setInviteKey] = useState("");
  const [bookingNumber, setBookingNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!name.trim() || !email.trim()) {
      setError("Bitte Name und E-Mail ausfüllen.");
      setLoading(false);
      return;
    }

    try {
      const body: Record<string, string> = {
        slotId,
        serviceId,
        email: email.trim(),
        name: name.trim(),
      };

      if (authRequirement === "key_only" && inviteKey.trim()) {
        body.inviteKey = inviteKey.trim();
      }

      if (bookingNumberRequired && bookingNumber.trim()) {
        body.bookingNumber = bookingNumber.trim();
      }

      const res = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Buchung fehlgeschlagen.");
      }

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Buchung fehlgeschlagen.",
      );
    } finally {
      setLoading(false);
    }
  };

  // The API rejects anonymous bookings for `registered_users` services with 401
  // — don't offer a form that cannot succeed.
  if (authRequirement === "registered_users" && !isAuthenticated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Anmeldung erforderlich</CardTitle>
          <CardDescription>
            {serviceName} — {slotLabel}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Für diesen Service ist eine Anmeldung erforderlich. Bitte melde dich an
            und wähle den Termin danach erneut.
          </p>
          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={onBack}>
              Zurück
            </Button>
            <Button asChild>
              <Link href="/auth/login">Anmelden</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Buchung abschließen</CardTitle>
        <CardDescription>
          {serviceName} — {slotLabel}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="booking-name">Name</Label>
            <Input
              id="booking-name"
              placeholder="Dein Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="booking-email">E-Mail</Label>
            <Input
              id="booking-email"
              type="email"
              placeholder="deine@email.de"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {authRequirement === "key_only" && (
            <div className="space-y-2">
              <Label htmlFor="booking-invite-key">Einladungsschlüssel</Label>
              <Input
                id="booking-invite-key"
                placeholder="Dein Einladungsschlüssel"
                value={inviteKey}
                onChange={(e) => setInviteKey(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          )}

          {bookingNumberRequired && (
            <div className="space-y-2">
              <Label htmlFor="booking-number">Buchungsnummer</Label>
              <Input
                id="booking-number"
                placeholder="Deine Buchungsnummer"
                value={bookingNumber}
                onChange={(e) => setBookingNumber(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              disabled={loading}
            >
              Zurück
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Wird gebucht..." : "Jetzt buchen"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
