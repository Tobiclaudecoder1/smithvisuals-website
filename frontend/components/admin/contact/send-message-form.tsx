"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, X } from "lucide-react";
import { useRef, useState } from "react";

/* ─── Types ─── */

type ContactFormTemplate = { id: string; key: string; name: string };
type InviteKey = {
  id: string;
  key_code: string;
  service_id: string | null;
  assigned_email: string | null;
  is_active: boolean;
};
type BookingNumber = {
  id: string;
  code: string;
  service_id: string | null;
  assigned_email: string | null;
  is_used: boolean;
};
type ServiceItem = { id: string; name: string; slug: string };

type LinkEntry = { type: string; url: string; label: string; meta?: string };

type Props = {
  contactFormTemplates: ContactFormTemplate[];
  inviteKeys: InviteKey[];
  bookingNumbers: BookingNumber[];
  services: ServiceItem[];
};

/* ─── Component ─── */

export default function SendMessageForm({
  contactFormTemplates,
  inviteKeys,
  bookingNumbers,
  services,
}: Props) {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [links, setLinks] = useState<LinkEntry[]>([]);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sub-select states
  const [linkTypeOpen, setLinkTypeOpen] = useState<string | null>(null);

  function getBaseUrl() {
    return typeof window !== "undefined" ? window.location.origin : "";
  }

  function insertLinkText(label: string, url: string, meta?: string) {
    const ta = textareaRef.current;
    const linkText = `[${label}](${url})`;

    if (ta) {
      const start = ta.selectionStart ?? message.length;
      const end = ta.selectionEnd ?? message.length;
      const before = message.slice(0, start);
      const after = message.slice(end);
      setMessage(`${before}${linkText}${after}`);
    } else {
      setMessage((prev) => `${prev}\n${linkText}`);
    }

    setLinks((prev) => [...prev, { type: linkTypeOpen ?? "page", url, label, meta }]);
    setLinkTypeOpen(null);
  }

  function handleLinkTypeSelect(value: string) {
    if (value === "page") {
      const url = `${getBaseUrl()}/`;
      insertLinkText("Seite", url);
      return;
    }
    // contact and booking need sub-selects
    setLinkTypeOpen(value);
  }

  function handleContactFormSelect(key: string) {
    const tmpl = contactFormTemplates.find((t) => t.key === key);
    if (!tmpl) return;
    const url = `${getBaseUrl()}/contact?key=${key}`;
    insertLinkText(`Kontaktformular: ${tmpl.name}`, url, `Formular: ${tmpl.name}`);
  }

  function handleBookingInsert(opts: {
    serviceSlug?: string;
    inviteKeyCode?: string;
    bookingNumberCode?: string;
  }) {
    const params = new URLSearchParams();
    const metaParts: string[] = [];

    if (opts.serviceSlug) {
      params.set("service", opts.serviceSlug);
      const svc = services.find((s) => s.slug === opts.serviceSlug);
      if (svc) metaParts.push(`Service: ${svc.name}`);
    }
    if (opts.inviteKeyCode) {
      params.set("key", opts.inviteKeyCode);
      metaParts.push(`Key: ${opts.inviteKeyCode.slice(0, 8)}...`);
    }
    if (opts.bookingNumberCode) {
      params.set("code", opts.bookingNumberCode);
      metaParts.push(`Code: ${opts.bookingNumberCode}`);
    }

    const query = params.toString();
    const url = `${getBaseUrl()}/booking${query ? `?${query}` : ""}`;
    insertLinkText("Termin buchen", url, metaParts.join(", ") || undefined);
  }

  function removeLink(index: number) {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSend() {
    setResult(null);

    if (!email.trim() || !subject.trim() || !message.trim()) {
      setResult({ ok: false, error: "Alle Felder müssen ausgefüllt sein." });
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/admin/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          links,
        }),
      });

      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !body.ok) {
        setResult({ ok: false, error: body.error ?? "Senden fehlgeschlagen." });
      } else {
        setResult({ ok: true });
        setEmail("");
        setSubject("");
        setMessage("");
        setLinks([]);
      }
    } catch (error) {
      console.error("[admin/contact] send message failed", error);
      setResult({ ok: false, error: "Netzwerkfehler beim Senden." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Neue Nachricht</CardTitle>
          <CardDescription>
            Verfasse eine E-Mail und sende sie direkt an den Empfänger.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="send-email">Empfänger (E-Mail)</Label>
            <Input
              id="send-email"
              type="email"
              placeholder="empfänger@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="send-subject">Betreff</Label>
            <Input
              id="send-subject"
              type="text"
              placeholder="Betreff der Nachricht"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="send-message">Nachricht</Label>
              <Select onValueChange={handleLinkTypeSelect} value="">
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Link einfügen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contact">Kontaktformular</SelectItem>
                  <SelectItem value="booking">Termin buchen</SelectItem>
                  <SelectItem value="page">Seite</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* ── Sub-select: Contact Form Key ── */}
            {linkTypeOpen === "contact" && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Kontaktformular auswählen</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => setLinkTypeOpen(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {contactFormTemplates.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Keine Formulare vorhanden.</p>
                ) : (
                  <div className="grid gap-2">
                    {contactFormTemplates.map((tmpl) => (
                      <button
                        key={tmpl.id}
                        type="button"
                        className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                        onClick={() => handleContactFormSelect(tmpl.key)}
                      >
                        <span>{tmpl.name}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {tmpl.key}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Sub-select: Booking with Service / Key / Code ── */}
            {linkTypeOpen === "booking" && (
              <BookingLinkBuilder
                services={services}
                inviteKeys={inviteKeys}
                bookingNumbers={bookingNumbers}
                onInsert={handleBookingInsert}
                onCancel={() => setLinkTypeOpen(null)}
              />
            )}

            <Textarea
              id="send-message"
              ref={textareaRef}
              placeholder="Deine Nachricht..."
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <Button onClick={handleSend} disabled={sending}>
            {sending ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-1.5 h-4 w-4" />
            )}
            {sending ? "Wird gesendet..." : "Nachricht senden"}
          </Button>

          {result && !result.ok && (
            <p className="text-sm text-red-500">{result.error}</p>
          )}
          {result?.ok && (
            <p className="text-sm text-emerald-500">Nachricht erfolgreich gesendet.</p>
          )}
        </CardContent>
      </Card>

      {/* ── Preview ── */}
      <Card>
        <CardHeader>
          <CardTitle>Vorschau</CardTitle>
          <CardDescription>So wird die Nachricht ungefähr aussehen.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border bg-muted/30 p-5 text-sm">
            <p className="mb-1 text-xs text-muted-foreground">
              An: {email || "—"}
            </p>
            <p className="mb-3 font-semibold">{subject || "(kein Betreff)"}</p>
            <div className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
              {message || "(kein Inhalt)"}
            </div>
            {links.length > 0 && (
              <div className="mt-4 border-t border-border pt-3 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Eingefügte Links:
                </p>
                {links.map((link, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-md border border-border/50 bg-background/50 px-3 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{link.label}</p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {link.url}
                      </p>
                      {link.meta && (
                        <p className="text-[10px] text-primary/70">{link.meta}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ml-2 h-6 w-6 shrink-0"
                      onClick={() => removeLink(i)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─── Booking Link Builder Sub-Component ─── */

function BookingLinkBuilder({
  services,
  inviteKeys,
  bookingNumbers,
  onInsert,
  onCancel,
}: {
  services: ServiceItem[];
  inviteKeys: InviteKey[];
  bookingNumbers: BookingNumber[];
  onInsert: (opts: {
    serviceSlug?: string;
    inviteKeyCode?: string;
    bookingNumberCode?: string;
  }) => void;
  onCancel: () => void;
}) {
  const [selectedService, setSelectedService] = useState<string>("");
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [selectedCode, setSelectedCode] = useState<string>("");

  // Filter keys/codes by selected service
  const filteredKeys = selectedService
    ? inviteKeys.filter(
        (k) => !k.service_id || k.service_id === selectedService,
      )
    : inviteKeys;

  const filteredCodes = selectedService
    ? bookingNumbers.filter(
        (c) => !c.service_id || c.service_id === selectedService,
      )
    : bookingNumbers;

  const selectedServiceSlug = services.find((s) => s.id === selectedService)?.slug;

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Buchungslink konfigurieren</p>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Service */}
      <div className="space-y-1">
        <Label className="text-xs">Service (optional)</Label>
        <Select value={selectedService} onValueChange={setSelectedService}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue placeholder="Alle Services" />
          </SelectTrigger>
          <SelectContent>
            {services.map((svc) => (
              <SelectItem key={svc.id} value={svc.id}>
                {svc.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Invite Key */}
      {filteredKeys.length > 0 && (
        <div className="space-y-1">
          <Label className="text-xs">Einladungskey (optional)</Label>
          <Select value={selectedKey} onValueChange={setSelectedKey}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Kein Key" />
            </SelectTrigger>
            <SelectContent>
              {filteredKeys.map((k) => (
                <SelectItem key={k.id} value={k.key_code}>
                  <span className="font-mono text-xs">
                    {k.key_code.slice(0, 8)}...
                  </span>
                  {k.assigned_email && (
                    <span className="ml-1.5 text-muted-foreground">
                      ({k.assigned_email})
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Booking Number */}
      {filteredCodes.length > 0 && (
        <div className="space-y-1">
          <Label className="text-xs">Buchungsnummer (optional)</Label>
          <Select value={selectedCode} onValueChange={setSelectedCode}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Kein Code" />
            </SelectTrigger>
            <SelectContent>
              {filteredCodes.map((c) => (
                <SelectItem key={c.id} value={c.code}>
                  <span className="font-mono text-xs">{c.code}</span>
                  {c.assigned_email && (
                    <span className="ml-1.5 text-muted-foreground">
                      ({c.assigned_email})
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {filteredKeys.length === 0 && filteredCodes.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Keine Keys oder Codes vorhanden. Der Link wird ohne Zugangscode eingefügt.
        </p>
      )}

      <Button
        size="sm"
        className="w-full"
        onClick={() =>
          onInsert({
            serviceSlug: selectedServiceSlug,
            inviteKeyCode: selectedKey || undefined,
            bookingNumberCode: selectedCode || undefined,
          })
        }
      >
        Buchungslink einfügen
      </Button>
    </div>
  );
}
