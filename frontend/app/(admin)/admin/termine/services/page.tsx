"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceRow } from "@/lib/appointments/types";
import ServiceForm from "@/components/admin/termine/service-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AdminServicesPage() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/services");
      const data = await res.json();
      if (data.ok) setServices(data.services);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Deferring into an IIFE keeps every setState out of the synchronous effect
    // body; on mount setLoading(true) is a no-op (loading already starts true).
    (async () => {
      await fetchServices();
    })();
  }, [fetchServices]);

  async function handleDelete(id: string) {
    if (!confirm("Service wirklich löschen?")) return;
    await fetch(`/api/admin/services/${id}`, { method: "DELETE" });
    fetchServices();
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Termine
          </p>
          <h1 className="mt-1 text-2xl font-semibold">Services</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Verwalte die buchbaren Services.
          </p>
        </div>
        <ServiceForm
          onSaved={fetchServices}
          trigger={<Button>Neuer Service</Button>}
        />
      </div>

      <Card className="p-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Laden...</p>
        ) : services.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Noch keine Services angelegt.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Dauer</TableHead>
                <TableHead>Preis</TableHead>
                <TableHead>Auth</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.map((svc) => (
                <TableRow key={svc.id}>
                  <TableCell className="font-medium">{svc.name}</TableCell>
                  <TableCell className="text-muted-foreground">{svc.slug}</TableCell>
                  <TableCell>{svc.duration_minutes} min</TableCell>
                  <TableCell>
                    {svc.price_cents != null
                      ? `${(svc.price_cents / 100).toFixed(2)} EUR`
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{svc.auth_requirement}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={svc.active ? "default" : "secondary"}>
                      {svc.active ? "Aktiv" : "Inaktiv"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <ServiceForm
                        service={svc}
                        onSaved={fetchServices}
                        trigger={
                          <Button variant="outline" size="sm">
                            Bearbeiten
                          </Button>
                        }
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(svc.id)}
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
    </main>
  );
}
