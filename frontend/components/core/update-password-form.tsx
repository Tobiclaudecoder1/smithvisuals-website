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
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  AuthError,
  ButtonSpinner,
  PasswordField,
  friendlyAuthError,
} from "@/components/core/auth-helpers";

export function UpdatePasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  // better-auth's reset link redirects here with either ?token= (valid) or
  // ?error=INVALID_TOKEN (expired/used). No recovery session is established,
  // so the token is the only thing that authorizes the change.
  const token = searchParams.get("token");
  const linkError = searchParams.get("error");

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (!token) {
        throw new Error(linkError ?? "INVALID_TOKEN");
      }
      const { error } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (error) throw new Error(error.code ?? error.message);
      router.push("/auth/login");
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
          <CardTitle className="text-2xl">Neues Passwort festlegen</CardTitle>
          <CardDescription>
            Bitte gib unten dein neues Passwort ein.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdatePassword}>
            <div className="flex flex-col gap-6">
              <PasswordField
                id="password"
                label="Neues Passwort"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                autoFocus
                placeholder="Neues Passwort"
                disabled={isLoading}
                invalid={!!error}
                describedBy={error ? "update-error" : undefined}
              />
              {error && <AuthError id="update-error" message={error} />}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <span className="inline-flex items-center gap-2">
                    <ButtonSpinner />
                    Wird gespeichert…
                  </span>
                ) : (
                  "Neues Passwort speichern"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
