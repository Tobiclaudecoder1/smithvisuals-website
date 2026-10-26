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
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AuthError,
  ButtonSpinner,
  PasswordField,
  friendlyAuthError,
} from "@/components/core/auth-helpers";

type SignUpResult = {
  error?: string | null;
  redirectTo?: string;
};

type SignUpFormProps = React.ComponentPropsWithoutRef<"div"> & {
  onSignUp?: (email: string, password: string) => Promise<SignUpResult | void>;
  modeLabel?: string;
};

export function SignUpForm({
  className,
  onSignUp,
  modeLabel,
  ...props
}: SignUpFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    if (password !== repeatPassword) {
      setError("Die Passwörter stimmen nicht überein.");
      setIsLoading(false);
      return;
    }

    try {
      if (onSignUp) {
        const result = await onSignUp(email, password);

        if (result?.error) {
          throw new Error(result.error);
        }

        router.push(result?.redirectTo ?? "/auth/sign-up-success");
      } else {
        // better-auth requires a name; we have no field for it, so mirror the
        // e-mail. callbackURL is where the verification link lands.
        const { error } = await authClient.signUp.email({
          email,
          password,
          name: email,
          callbackURL: "/protected",
        });
        if (error) throw new Error(error.code ?? error.message);
        router.push("/auth/sign-up-success");
      }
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
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Registrieren</CardTitle>
          <CardDescription>Erstelle ein neues Konto.</CardDescription>
          {modeLabel ? (
            <p className="mt-1 flex items-start gap-2 rounded-md border border-border bg-secondary px-3 py-2 text-sm text-foreground">
              <span
                className="mt-1 h-3 w-1 shrink-0 rounded-full bg-accent"
                aria-hidden
              />
              {modeLabel}
            </p>
          ) : null}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp}>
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
                  aria-describedby={error ? "signup-error" : undefined}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <PasswordField
                id="password"
                label="Passwort"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                disabled={isLoading}
                invalid={!!error}
                describedBy={error ? "signup-error" : undefined}
              />

              <PasswordField
                id="repeat-password"
                label="Passwort wiederholen"
                value={repeatPassword}
                onChange={setRepeatPassword}
                autoComplete="new-password"
                disabled={isLoading}
                invalid={!!error}
                describedBy={error ? "signup-error" : undefined}
              />

              {error && <AuthError id="signup-error" message={error} />}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <span className="inline-flex items-center gap-2">
                    <ButtonSpinner />
                    Konto wird erstellt…
                  </span>
                ) : (
                  "Registrieren"
                )}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm text-muted-foreground">
              Bereits ein Konto?{" "}
              <Link
                href="/auth/login"
                className="text-primary underline underline-offset-4 transition-colors hover:text-accent-ink"
              >
                Anmelden
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
