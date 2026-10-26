"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * Mappt rohe better-auth-Fehlercodes/-meldungen auf wenige freundliche
 * deutsche Texte. Unbekannte Fehler fallen auf eine generische Meldung zurück.
 * Die Codes stammen aus `authClient.$ERROR_CODES` (SCREAMING_SNAKE_CASE); die
 * Substring-Prüfungen decken zusätzlich die ausgeschriebenen Meldungen ab.
 */
export function friendlyAuthError(raw?: string | null): string {
  const msg = (raw ?? "").toLowerCase().replace(/_/g, " ");

  if (!msg.trim()) return "Es ist ein Fehler aufgetreten. Bitte versuche es erneut.";

  if (
    msg.includes("invalid login") ||
    msg.includes("invalid credentials") ||
    msg.includes("invalid email or password") ||
    msg.includes("invalid password") ||
    msg.includes("wrong password") ||
    msg.includes("user not found") ||
    msg.includes("anmeldedaten")
  ) {
    return "E-Mail-Adresse oder Passwort ist nicht korrekt.";
  }
  if (
    msg.includes("already registered") ||
    msg.includes("already exists") ||
    msg.includes("already been registered") ||
    msg.includes("user already")
  ) {
    return "Diese E-Mail-Adresse ist bereits registriert.";
  }
  if (
    msg.includes("email not confirmed") ||
    msg.includes("not confirmed") ||
    msg.includes("email not verified")
  ) {
    return "Bitte bestätige zuerst deine E-Mail-Adresse.";
  }
  if (msg.includes("invalid token") || msg.includes("token expired")) {
    return "Der Link ist ungültig oder abgelaufen. Bitte fordere einen neuen an.";
  }
  if (msg.includes("smtp")) {
    return "E-Mail-Versand ist auf diesem Server nicht konfiguriert. Bitte wende dich an den Administrator.";
  }
  if (msg.includes("banned")) {
    return "Dieses Konto wurde gesperrt.";
  }
  if (msg.includes("invalid email")) {
    return "Bitte gib eine gültige E-Mail-Adresse ein.";
  }
  if (
    msg.includes("password should be") ||
    msg.includes("password is too short") ||
    msg.includes("password too short") ||
    msg.includes("at least")
  ) {
    return "Das Passwort ist zu kurz. Bitte wähle ein längeres Passwort.";
  }
  if (msg.includes("password too long")) {
    return "Das Passwort ist zu lang.";
  }
  if (msg.includes("rate limit") || msg.includes("too many")) {
    return "Zu viele Versuche. Bitte warte einen Moment und versuche es erneut.";
  }
  if (
    msg.includes("network") ||
    msg.includes("failed to fetch") ||
    msg.includes("fetch failed") ||
    msg.includes("load failed")
  ) {
    return "Netzwerkfehler. Bitte prüfe deine Verbindung und versuche es erneut.";
  }
  if (msg.includes("email and password are required") || msg.includes("required")) {
    return "Bitte E-Mail-Adresse und Passwort eingeben.";
  }

  return "Es ist ein Fehler aufgetreten. Bitte versuche es erneut.";
}

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  autoFocus?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  /** Rechts neben dem Label (z.B. „Passwort vergessen?"-Link). */
  trailing?: React.ReactNode;
};

/**
 * Passwortfeld mit Show/Hide-Toggle (lucide Eye/EyeOff) und dezentem
 * Caps-Lock-Hinweis. Türkis-Hover auf dem Toggle.
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  autoFocus,
  disabled,
  invalid,
  describedBy,
  placeholder,
  trailing,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const capsId = useId();

  const describedByIds = [describedBy, capsLock ? capsId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid gap-2">
      <div className="flex items-center">
        <Label htmlFor={id}>{label}</Label>
        {trailing ? <div className="ml-auto">{trailing}</div> : null}
      </div>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          required
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedByIds || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
          onKeyDown={(e) => setCapsLock(e.getModifierState("CapsLock"))}
          className="pr-10"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={visible}
          aria-label={visible ? "Passwort verbergen" : "Passwort anzeigen"}
          onClick={() => setVisible((v) => !v)}
          className={cn(
            "absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-accent",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden />
          ) : (
            <Eye className="h-4 w-4" aria-hidden />
          )}
        </button>
      </div>
      {capsLock ? (
        <p id={capsId} className="text-xs text-muted-foreground">
          Hinweis: Die Feststelltaste (Caps Lock) ist aktiviert.
        </p>
      ) : null}
    </div>
  );
}

/** Inline-Spinner für Submit-Buttons (respektiert prefers-reduced-motion). */
export function ButtonSpinner() {
  return (
    <span
      aria-hidden
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
    />
  );
}

/** Fehlercontainer mit Live-Region für Screenreader. */
export function AuthError({ id, message }: { id: string; message: string }) {
  return (
    <p
      id={id}
      role="alert"
      aria-live="assertive"
      className="text-sm text-destructive"
    >
      {message}
    </p>
  );
}
