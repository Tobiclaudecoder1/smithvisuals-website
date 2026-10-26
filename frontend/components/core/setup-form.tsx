"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  AuthError,
  ButtonSpinner,
  PasswordField,
} from "@/components/core/auth-helpers";

type SetupResult = { error: string | null };

type SetupFormProps = React.ComponentPropsWithoutRef<"div"> & {
  onSetup: (
    key: string,
    email: string,
    password: string,
  ) => Promise<SetupResult>;
  /** ISO-Zeitpunkt, bis zu dem der aktuelle Schlüssel gilt. */
  keyExpiresAt: string | null;
};

/**
 * Der Einstieg in eine Installation ohne Administrator.
 *
 * Zwei Schritte mit Absicht: erst die Erklärung, wo der Schlüssel steht, dann
 * das Formular. Wer hier landet, ohne ins Server-Log geschaut zu haben, soll
 * nicht vor einem Feld sitzen, das er nicht ausfüllen kann.
 */
export function SetupForm({
  className,
  onSetup,
  keyExpiresAt,
  ...props
}: SetupFormProps) {
  const [started, setStarted] = useState(false);
  const [key, setKey] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const expiry = keyExpiresAt
    ? new Date(keyExpiresAt).toLocaleString("de-DE", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (password !== repeatPassword) {
      setError("Die Passwörter stimmen nicht überein.");
      return;
    }

    setIsLoading(true);
    try {
      const result = await onSetup(key, email, password);
      if (result.error) {
        setError(result.error);
        return;
      }
      // Der Sign-up meldet den frischen Admin gleich an; ohne refresh() würde
      // der Proxy noch mit der alten Session-Annahme antworten.
      router.refresh();
      router.push("/admin");
    } catch {
      setError("Das Setup ist fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Installation einrichten</CardTitle>
          <CardDescription>
            Diese Installation hat noch keinen Administrator.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-md border border-border bg-secondary px-3 py-3 text-sm">
            <p className="font-medium text-foreground">
              Der Setup-Schlüssel steht im Server-Log.
            </p>
            <p className="mt-1 text-muted-foreground">
              Er wird beim Start ausgegeben — im Terminal von{" "}
              <code className="rounded bg-background px-1 py-0.5 text-xs">
                pnpm dev
              </code>{" "}
              bzw. unter{" "}
              <code className="rounded bg-background px-1 py-0.5 text-xs">
                docker compose logs
              </code>
              .
            </p>
            {expiry ? (
              <p className="mt-2 text-muted-foreground">
                Gültig bis <span className="text-foreground">{expiry}</span>.
                Danach erzeugt der nächste Aufruf dieser Seite einen neuen
                Schlüssel und schreibt ihn ins Log.
              </p>
            ) : null}
          </div>

          {!started ? (
            <Button className="w-full" onClick={() => setStarted(true)}>
              Setup durchführen
            </Button>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="setup-key">Setup-Schlüssel</Label>
                <Input
                  id="setup-key"
                  required
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="ABCD-EFGH-JKMN-PQRS-TVWX-YZ23"
                  className="font-mono tracking-wider uppercase"
                  disabled={isLoading}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "setup-error" : undefined}
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="setup-email">E-Mail-Adresse</Label>
                <Input
                  id="setup-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@beispiel.de"
                  disabled={isLoading}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "setup-error" : undefined}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <PasswordField
                id="setup-password"
                label="Passwort"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                disabled={isLoading}
                invalid={!!error}
                describedBy={error ? "setup-error" : undefined}
              />

              <PasswordField
                id="setup-repeat-password"
                label="Passwort wiederholen"
                value={repeatPassword}
                onChange={setRepeatPassword}
                autoComplete="new-password"
                disabled={isLoading}
                invalid={!!error}
                describedBy={error ? "setup-error" : undefined}
              />

              {error && <AuthError id="setup-error" message={error} />}

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <span className="inline-flex items-center gap-2">
                    <ButtonSpinner />
                    Administrator wird angelegt…
                  </span>
                ) : (
                  "Administrator anlegen"
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
