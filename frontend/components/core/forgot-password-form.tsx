"use client";

import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth/client";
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
import Link from "next/link";
import { useState } from "react";
import {
  AuthError,
  ButtonSpinner,
  friendlyAuthError,
} from "@/components/core/auth-helpers";

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // better-auth mails a link to its own /api/auth/reset-password/<token>,
      // which validates the token and 302s to redirectTo?token=<token>.
      const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/auth/update-password`,
      });
      if (error) throw new Error(error.code ?? error.message);
      setSuccess(true);
    } catch (error: unknown) {
      setError(
        friendlyAuthError(error instanceof Error ? error.message : null),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      {success ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">E-Mail überprüfen</CardTitle>
            <CardDescription>
              Anweisungen zum Zurücksetzen gesendet
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Falls du dich mit dieser E-Mail-Adresse und einem Passwort
              registriert hast, erhältst du gleich eine E-Mail zum Zurücksetzen
              deines Passworts.
            </p>
            <Link
              href="/auth/login"
              className="inline-block text-sm text-primary underline underline-offset-4 transition-colors hover:text-accent"
            >
              Zurück zum Login
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Passwort zurücksetzen</CardTitle>
            <CardDescription>
              Gib deine E-Mail-Adresse ein und wir senden dir einen Link zum
              Zurücksetzen deines Passworts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleForgotPassword}>
              <div className="flex flex-col gap-6">
                <div className="grid gap-2">
                  <Label htmlFor="email">E-Mail-Adresse</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@beispiel.de"
                    required
                    autoFocus
                    autoComplete="email"
                    disabled={isLoading}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? "forgot-error" : undefined}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {error && <AuthError id="forgot-error" message={error} />}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                  aria-busy={isLoading}
                >
                  {isLoading ? (
                    <span className="inline-flex items-center gap-2">
                      <ButtonSpinner />
                      Wird gesendet…
                    </span>
                  ) : (
                    "Link zum Zurücksetzen senden"
                  )}
                </Button>
              </div>
              <div className="mt-4 text-center text-sm text-muted-foreground">
                Bereits ein Konto?{" "}
                <Link
                  href="/auth/login"
                  className="text-primary underline underline-offset-4 transition-colors hover:text-accent"
                >
                  Anmelden
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
