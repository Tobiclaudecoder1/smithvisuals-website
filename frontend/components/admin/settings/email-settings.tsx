"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Save,
  Send,
  Server,
  Shield,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SmtpConfig } from "@/lib/email/smtp";
import type { FormEmailSettings } from "@/lib/contact/types";

export function SmtpSection({
  initialConfig,
  saveSmtp,
  testConnection,
  sendTestEmail,
}: {
  initialConfig: SmtpConfig;
  saveSmtp: (config: SmtpConfig) => Promise<{ error: string | null }>;
  testConnection: (
    config: SmtpConfig,
  ) => Promise<{ ok: boolean; error?: string }>;
  sendTestEmail: (to: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [config, setConfig] = useState<SmtpConfig>(initialConfig);
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveResult, setSaveResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);
  const [sendResult, setSendResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);
  const [testEmailTo, setTestEmailTo] = useState(config.email);

  function updateField<K extends keyof SmtpConfig>(key: K, value: SmtpConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setSaveResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const { error } = await saveSmtp(config);
      setSaveResult(error ? { ok: false, error } : { ok: true });
    });
  }

  function handleTest() {
    setTestResult(null);
    startTransition(async () => {
      const result = await testConnection(config);
      setTestResult(result);
    });
  }

  function handleSendTest() {
    if (!testEmailTo.includes("@")) return;
    setSendResult(null);
    startTransition(async () => {
      const result = await sendTestEmail(testEmailTo.trim());
      setSendResult(result);
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            SMTP E-Mail
          </CardTitle>
          <Badge
            className={cn(
              "text-xs",
              config.enabled
                ? "bg-green-500/20 text-green-400"
                : "bg-red-500/20 text-red-400",
            )}
          >
            {config.enabled ? "Aktiv" : "Deaktiviert"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <Label className="text-sm">SMTP aktivieren</Label>
          <Switch
            checked={config.enabled}
            onCheckedChange={(v) => updateField("enabled", v)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Server className="h-3 w-3" /> SMTP Host
            </Label>
            <Input
              value={config.host}
              onChange={(e) => updateField("host", e.target.value)}
              placeholder="smtp.example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Shield className="h-3 w-3" /> Port
            </Label>
            <Input
              type="number"
              value={config.port}
              onChange={(e) =>
                updateField("port", parseInt(e.target.value) || 465)
              }
              placeholder="465"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Mail className="h-3 w-3" /> E-Mail / Benutzer
            </Label>
            <Input
              value={config.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="mail@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Passwort</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={config.password}
                onChange={(e) => updateField("password", e.target.value)}
                placeholder="••••••••"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs text-muted-foreground">
              Absendername
            </Label>
            <Input
              value={config.senderName}
              onChange={(e) => updateField("senderName", e.target.value)}
              placeholder="Physiques Unlimited"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1 h-4 w-4" />
            )}
            SMTP Speichern
          </Button>
          {saveResult && (
            <span
              className={cn(
                "flex items-center gap-1 text-sm",
                saveResult.ok ? "text-green-400" : "text-red-400",
              )}
            >
              {saveResult.ok ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Gespeichert
                </>
              ) : (
                <>
                  <X className="h-4 w-4" /> {saveResult.error}
                </>
              )}
            </span>
          )}
        </div>

        <div className="border-t border-border pt-4">
          <h3 className="text-sm font-medium">Verbindung testen</h3>
          <div className="mt-3 flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleTest}
              disabled={isPending || !config.enabled}
            >
              {isPending ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Server className="mr-1 h-4 w-4" />
              )}
              Verbindung prüfen
            </Button>
            {testResult && (
              <span
                className={cn(
                  "flex items-center gap-1 text-sm",
                  testResult.ok ? "text-green-400" : "text-red-400",
                )}
              >
                {testResult.ok ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Erfolgreich
                  </>
                ) : (
                  <>
                    <X className="h-4 w-4" /> {testResult.error}
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <h3 className="text-sm font-medium">Test-E-Mail senden</h3>
          <div className="mt-3 flex items-center gap-3">
            <Input
              value={testEmailTo}
              onChange={(e) => setTestEmailTo(e.target.value)}
              placeholder="empfänger@example.com"
              className="max-w-xs"
              type="email"
            />
            <Button
              size="sm"
              onClick={handleSendTest}
              disabled={isPending || !config.enabled || !testEmailTo.includes("@")}
            >
              {isPending ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-1 h-4 w-4" />
              )}
              Senden
            </Button>
          </div>
          {sendResult && (
            <div className="mt-2 flex items-center gap-1 text-sm">
              {sendResult.ok ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                  <span className="text-green-400">Test-E-Mail gesendet!</span>
                </>
              ) : (
                <>
                  <X className="h-4 w-4 text-red-400" />
                  <span className="text-red-400">{sendResult.error}</span>
                </>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Global Email Notification Settings ─── */

export function GlobalEmailSettingsSection({
  initialConfig,
  saveConfig,
}: {
  initialConfig: FormEmailSettings;
  saveConfig: (config: FormEmailSettings) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<FormEmailSettings>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setResult(null);
    const res = await saveConfig(config);
    setSaving(false);
    setResult(res.error ? { ok: false, error: res.error } : { ok: true });
  };

  const toggles: Array<{ key: keyof FormEmailSettings; label: string; desc: string }> = [
    { key: "sendCustomerConfirmation", label: "Kunden-Bestätigung", desc: "Bestätigungsmail an Kunden nach Formular-Absenden" },
    { key: "useAuthEmail", label: "Auth-Email nutzen", desc: "Eingeloggte User-Email verwenden wenn kein Email-Feld" },
    { key: "sendAdminNotification", label: "Admin-Benachrichtigung", desc: "Benachrichtigung an Admin-SMTP bei neuen Anfragen" },
    { key: "sendReplyToCustomer", label: "Antwort an Kunde", desc: "Email an Kunde wenn Admin auf Ticket antwortet" },
    { key: "sendReplyCopyToAdmin", label: "Admin-Kopie", desc: "Kopie an Admin-SMTP bei jeder Antwort" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          E-Mail Benachrichtigungen (Global)
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Standard-Einstellungen für alle Kontaktformulare. Einzelne Formulare können diese überschreiben.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label className="text-xs">Kunden-Email Feld (Standard)</Label>
            <Input
              value={config.customerEmailField}
              onChange={(e) => setConfig((c) => ({ ...c, customerEmailField: e.target.value }))}
              placeholder="email"
              className="h-9 text-sm font-mono"
            />
            <p className="text-[11px] text-muted-foreground">Feldname im Formular für Kunden-Email</p>
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs">Admin Betreff-Prefix</Label>
            <Input
              value={config.adminSubjectPrefix}
              onChange={(e) => setConfig((c) => ({ ...c, adminSubjectPrefix: e.target.value }))}
              placeholder="NEUE NACHRICHT"
              className="h-9 text-sm"
            />
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs">CC (kommasepariert)</Label>
            <Input
              value={config.adminCc}
              onChange={(e) => setConfig((c) => ({ ...c, adminCc: e.target.value }))}
              placeholder="cc@example.com"
              className="h-9 text-sm"
            />
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs">BCC (kommasepariert)</Label>
            <Input
              value={config.adminBcc}
              onChange={(e) => setConfig((c) => ({ ...c, adminBcc: e.target.value }))}
              placeholder="archiv@example.com"
              className="h-9 text-sm"
            />
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Benachrichtigungs-Optionen
          </p>
          {toggles.map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
              <Switch
                checked={!!config[key]}
                onCheckedChange={() => setConfig((c) => ({ ...c, [key]: !c[key] }))}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Button type="button" onClick={handleSave} disabled={saving} size="sm">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Speichern
          </Button>
          {result && (
            <span className={cn("text-sm", result.ok ? "text-green-600" : "text-red-500")}>
              {result.ok ? "Gespeichert" : result.error}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
