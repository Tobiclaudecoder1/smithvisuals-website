"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceRow, BookingNumberRow, InviteKeyRow } from "@/lib/appointments/types";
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

export default function KeysManager() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [bookingNumbers, setBookingNumbers] = useState<BookingNumberRow[]>([]);
  const [inviteKeys, setInviteKeys] = useState<InviteKeyRow[]>([]);
  const [loadingNumbers, setLoadingNumbers] = useState(false);
  const [loadingKeys, setLoadingKeys] = useState(false);

  // Generate booking numbers
  const [genCount, setGenCount] = useState("10");
  const [genService, setGenService] = useState<string>("none");
  const [generating, setGenerating] = useState(false);

  // Create invite key
  const [ikOpen, setIkOpen] = useState(false);
  const [ikKey, setIkKey] = useState("");
  const [ikService, setIkService] = useState<string>("none");
  const [ikEmail, setIkEmail] = useState("");
  const [ikMaxUses, setIkMaxUses] = useState("1");
  const [ikExpiry, setIkExpiry] = useState("");
  const [ikCreating, setIkCreating] = useState(false);

  useEffect(() => {
    fetch("/api/admin/services")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setServices(d.services);
      });
  }, []);

  const fetchBookingNumbers = useCallback(async () => {
    setLoadingNumbers(true);
    try {
      const res = await fetch("/api/admin/appointments/booking-numbers");
      const data = await res.json();
      if (data.ok) setBookingNumbers(data.numbers);
    } finally {
      setLoadingNumbers(false);
    }
  }, []);

  const fetchInviteKeys = useCallback(async () => {
    setLoadingKeys(true);
    try {
      const res = await fetch("/api/admin/appointments/invite-keys");
      const data = await res.json();
      if (data.ok) setInviteKeys(data.keys);
    } finally {
      setLoadingKeys(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await Promise.all([fetchBookingNumbers(), fetchInviteKeys()]);
    })();
  }, [fetchBookingNumbers, fetchInviteKeys]);

  async function handleGenerate() {
    setGenerating(true);
    try {
      await fetch("/api/admin/appointments/booking-numbers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: parseInt(genCount) || 10,
          service_id: genService !== "none" ? genService : undefined,
        }),
      });
      fetchBookingNumbers();
    } finally {
      setGenerating(false);
    }
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    setIkCreating(true);
    try {
      await fetch("/api/admin/appointments/invite-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: ikKey,
          service_id: ikService !== "none" ? ikService : null,
          email: ikEmail || null,
          max_uses: parseInt(ikMaxUses) || 1,
          active: true,
          expires_at: ikExpiry || null,
        }),
      });
      setIkOpen(false);
      setIkKey("");
      setIkEmail("");
      setIkMaxUses("1");
      setIkExpiry("");
      setIkService("none");
      fetchInviteKeys();
    } finally {
      setIkCreating(false);
    }
  }

  async function deactivateKey(id: string) {
    await fetch("/api/admin/appointments/invite-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _action: "deactivate", id }),
    });
    // Alternatively we could add a PATCH route. For now, re-fetch.
    fetchInviteKeys();
  }

  const usedCount = bookingNumbers.filter((n) => n.used).length;
  const unusedCount = bookingNumbers.length - usedCount;

  return (
    <div className="space-y-8">
      {/* SECTION: Booking Numbers */}
      <section>
        <h2 className="mb-4 text-xl font-semibold">Buchungsnummern</h2>

        <Card className="mb-4 p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label>Anzahl</Label>
              <Input
                type="number"
                className="w-[100px]"
                value={genCount}
                onChange={(e) => setGenCount(e.target.value)}
                min={1}
              />
            </div>
            <div className="space-y-2">
              <Label>Service (optional)</Label>
              <Select value={genService} onValueChange={setGenService}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Keiner</SelectItem>
                  {services.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleGenerate} disabled={generating}>
              {generating ? "Generiere..." : "Generieren"}
            </Button>
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-4 flex gap-4 text-sm">
            <span>
              Gesamt: <strong>{bookingNumbers.length}</strong>
            </span>
            <span>
              Verwendet: <strong>{usedCount}</strong>
            </span>
            <span>
              Verfügbar: <strong>{unusedCount}</strong>
            </span>
          </div>
          {loadingNumbers ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Laden...
            </p>
          ) : bookingNumbers.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Keine Buchungsnummern vorhanden.
            </p>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Erstellt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookingNumbers.map((bn) => (
                    <TableRow key={bn.id}>
                      <TableCell className="font-mono text-sm">{bn.code}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {bn.service_id
                          ? services.find((s) => s.id === bn.service_id)?.name ?? bn.service_id
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={bn.used ? "secondary" : "default"}>
                          {bn.used ? "Verwendet" : "Verfügbar"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(bn.created_at).toLocaleDateString("de-DE")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </section>

      {/* SECTION: Invite Keys */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Invite Keys</h2>
          <Dialog open={ikOpen} onOpenChange={setIkOpen}>
            <DialogTrigger asChild>
              <Button>Neuer Key</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Invite Key erstellen</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateKey} className="space-y-4">
                <div className="space-y-2">
                  <Label>Key</Label>
                  <Input
                    value={ikKey}
                    onChange={(e) => setIkKey(e.target.value)}
                    required
                    placeholder="z.B. WELCOME2024"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Service (optional)</Label>
                  <Select value={ikService} onValueChange={setIkService}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Keiner</SelectItem>
                      {services.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Email (optional)</Label>
                  <Input
                    type="email"
                    value={ikEmail}
                    onChange={(e) => setIkEmail(e.target.value)}
                    placeholder="Für bestimmte E-Mail"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Max. Verwendungen</Label>
                    <Input
                      type="number"
                      value={ikMaxUses}
                      onChange={(e) => setIkMaxUses(e.target.value)}
                      min={1}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Ablauf (optional)</Label>
                    <Input
                      type="date"
                      value={ikExpiry}
                      onChange={(e) => setIkExpiry(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIkOpen(false)}
                  >
                    Abbrechen
                  </Button>
                  <Button type="submit" disabled={ikCreating}>
                    {ikCreating ? "Erstelle..." : "Erstellen"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="p-4">
          {loadingKeys ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Laden...
            </p>
          ) : inviteKeys.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Keine Invite Keys vorhanden.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>E-Mail</TableHead>
                  <TableHead>Verwendung</TableHead>
                  <TableHead>Ablauf</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aktionen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inviteKeys.map((ik) => (
                  <TableRow key={ik.id}>
                    <TableCell className="font-mono text-sm">{ik.key}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {ik.service_id
                        ? services.find((s) => s.id === ik.service_id)?.name ?? ik.service_id
                        : "-"}
                    </TableCell>
                    <TableCell className="text-xs">{ik.email ?? "-"}</TableCell>
                    <TableCell>
                      {ik.use_count}/{ik.max_uses}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {ik.expires_at
                        ? new Date(ik.expires_at).toLocaleDateString("de-DE")
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={ik.active ? "default" : "secondary"}>
                        {ik.active ? "Aktiv" : "Deaktiviert"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {ik.active && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deactivateKey(ik.id)}
                        >
                          Deaktivieren
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}
