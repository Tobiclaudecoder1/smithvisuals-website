"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type BlockedIp = {
  ip: string;
  route: string;
  attempts: number;
  blocked_until: string;
};

type ActivityEntry = {
  ip: string;
  route: string;
  attempts: number;
  window_start: string;
  blocked_until: string | null;
};

export function SecurityPanel() {
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loadingBlocked, setLoadingBlocked] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  // Wall-clock reference for relative countdowns; refreshed alongside each data
  // load so the impure Date.now() read stays out of render.
  const [now, setNow] = useState(() => Date.now());

  const fetchBlocked = useCallback(async () => {
    setLoadingBlocked(true);
    try {
      const res = await fetch("/api/admin/security/blocked");
      const data = await res.json();
      setNow(Date.now());
      setBlockedIps(data.blocked ?? []);
    } finally {
      setLoadingBlocked(false);
    }
  }, []);

  const fetchActivity = useCallback(async () => {
    setLoadingActivity(true);
    try {
      const res = await fetch("/api/admin/security/activity");
      const data = await res.json();
      setNow(Date.now());
      setActivity(data.activity ?? []);
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    // Initial data load. loadingBlocked/loadingActivity already start `true`,
    // so we defer the fetches into an async IIFE: any setState happens after an
    // await, not as a synchronous statement of the effect body.
    (async () => {
      await Promise.all([fetchBlocked(), fetchActivity()]);
    })();
  }, [fetchBlocked, fetchActivity]);

  const handleUnblock = async (ip: string, route?: string) => {
    const key = `unblock-${ip}-${route ?? "all"}`;
    setActionLoading(key);
    try {
      await fetch("/api/admin/security/unblock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip, route }),
      });
      await fetchBlocked();
      await fetchActivity();
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnblockAll = async () => {
    setActionLoading("unblock-all");
    try {
      await Promise.all(
        blockedIps.map((entry) =>
          fetch("/api/admin/security/unblock", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ip: entry.ip, route: entry.route }),
          }),
        ),
      );
      await fetchBlocked();
      await fetchActivity();
    } finally {
      setActionLoading(null);
    }
  };

  const handleBlock = async (ip: string, route: string, hours = 24) => {
    const key = `block-${ip}-${route}`;
    setActionLoading(key);
    try {
      await fetch("/api/admin/security/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip, route, hours }),
      });
      await fetchBlocked();
      await fetchActivity();
    } finally {
      setActionLoading(null);
    }
  };

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function minutesLeft(iso: string) {
    // Relative-time display against `now`, which is captured at each data load
    // (see fetchBlocked/fetchActivity) — keeps the read pure during render.
    const diff = new Date(iso).getTime() - now;
    if (diff <= 0) return "abgelaufen";
    const mins = Math.ceil(diff / 60000);
    return `noch ${mins} Min.`;
  }

  return (
    <Tabs defaultValue="blocked" className="w-full">
      <TabsList className="mb-6">
        <TabsTrigger value="blocked">Gesperrte IPs</TabsTrigger>
        <TabsTrigger value="activity">Letzte Aktivitat</TabsTrigger>
      </TabsList>

      {/* Tab 1: Blocked IPs */}
      <TabsContent value="blocked">
        <div className="mb-4 flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchBlocked}
            disabled={loadingBlocked}
          >
            {loadingBlocked ? "Laden..." : "Aktualisieren"}
          </Button>
          {blockedIps.length > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleUnblockAll}
              disabled={actionLoading === "unblock-all"}
            >
              {actionLoading === "unblock-all" ? "..." : "Alle entsperren"}
            </Button>
          )}
          <Badge variant="secondary">{blockedIps.length} gesperrt</Badge>
        </div>

        {blockedIps.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Keine gesperrten IPs gefunden.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>IP-Adresse</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Versuche</TableHead>
                <TableHead>Gesperrt bis</TableHead>
                <TableHead className="text-right">Aktion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {blockedIps.map((entry) => {
                const key = `unblock-${entry.ip}-${entry.route}`;
                return (
                  <TableRow key={`${entry.ip}-${entry.route}`}>
                    <TableCell className="font-mono text-sm">
                      {entry.ip}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{entry.route}</Badge>
                    </TableCell>
                    <TableCell>{entry.attempts}</TableCell>
                    <TableCell>
                      <span className="text-sm">
                        {formatDate(entry.blocked_until)}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({minutesLeft(entry.blocked_until)})
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUnblock(entry.ip, entry.route)}
                        disabled={actionLoading === key}
                      >
                        {actionLoading === key ? "..." : "Entsperren"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </TabsContent>

      {/* Tab 2: Recent Activity */}
      <TabsContent value="activity">
        <div className="mb-4 flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchActivity}
            disabled={loadingActivity}
          >
            {loadingActivity ? "Laden..." : "Aktualisieren"}
          </Button>
          <Badge variant="secondary">{activity.length} Einträge</Badge>
        </div>

        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Keine Aktivitat gefunden.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>IP-Adresse</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Versuche</TableHead>
                <TableHead>Zuletzt aktiv</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activity.map((entry) => {
                const blockKey = `block-${entry.ip}-${entry.route}`;
                const isBlocked =
                  entry.blocked_until &&
                  new Date(entry.blocked_until) > new Date();
                return (
                  <TableRow key={`${entry.ip}-${entry.route}`}>
                    <TableCell className="font-mono text-sm">
                      {entry.ip}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{entry.route}</Badge>
                    </TableCell>
                    <TableCell>{entry.attempts}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(entry.window_start)}
                    </TableCell>
                    <TableCell>
                      {isBlocked ? (
                        <Badge variant="destructive">Gesperrt</Badge>
                      ) : entry.attempts >= 3 ? (
                        <Badge variant="secondary">Verdachtig</Badge>
                      ) : (
                        <Badge variant="outline">Normal</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {isBlocked ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleUnblock(entry.ip, entry.route)
                          }
                          disabled={
                            actionLoading ===
                            `unblock-${entry.ip}-${entry.route}`
                          }
                        >
                          Entsperren
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            handleBlock(entry.ip, entry.route, 24)
                          }
                          disabled={actionLoading === blockKey}
                        >
                          {actionLoading === blockKey ? "..." : "Sperren (24h)"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </TabsContent>
    </Tabs>
  );
}
