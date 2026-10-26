"use client";

import { cn } from "@/lib/utils";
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
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion";
import {
  AuthError,
  ButtonSpinner,
  PasswordField,
  friendlyAuthError,
} from "@/components/core/auth-helpers";

/**
 * Post-login destination. Only same-origin *relative* paths are honoured —
 * "//evil.tld", "/\evil.tld" and "https://evil.tld" are all absolute URLs to a
 * browser (it normalises a backslash to "/" in the authority position), so
 * echoing them back would turn the login page into an open redirect.
 */
function safeNext(next: string | null): string {
  // "/" alone is fine; anything else must start with "/" followed by a
  // character that cannot begin an authority.
  return next && /^\/($|[^/\\])/.test(next) ? next : "/protected";
}

function generateCaptcha() {
  const a = Math.floor(Math.random() * 10);
  const b = Math.floor(Math.random() * 10);
  return { a, b, answer: a + b };
}

// Failed-attempt count read from sessionStorage as an external store: server
// snapshot is 0 (SSR/first render show no captcha, avoiding a hydration
// mismatch), the client snapshot reflects the stored count. `attemptsVersion`
// lets in-tab writes force a re-read since `storage` events don't fire in the
// originating tab.
const FAILED_ATTEMPTS_KEY = "login_failed_attempts";
let attemptsVersion = 0;
const attemptsListeners = new Set<() => void>();
function setFailedAttemptsStore(count: number | null) {
  if (count === null) sessionStorage.removeItem(FAILED_ATTEMPTS_KEY);
  else sessionStorage.setItem(FAILED_ATTEMPTS_KEY, String(count));
  attemptsVersion++;
  attemptsListeners.forEach((l) => l());
}
function subscribeAttempts(onChange: () => void): () => void {
  attemptsListeners.add(onChange);
  if (typeof window !== "undefined") window.addEventListener("storage", onChange);
  return () => {
    attemptsListeners.delete(onChange);
    if (typeof window !== "undefined") window.removeEventListener("storage", onChange);
  };
}
function readFailedAttempts(): number {
  void attemptsVersion;
  const stored = sessionStorage.getItem(FAILED_ATTEMPTS_KEY);
  if (!stored) return 0;
  const n = parseInt(stored, 10);
  return Number.isNaN(n) ? 0 : n;
}

export function LoginForm({
  className,
  hideSignUpLink,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & { hideSignUpLink?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const failedAttempts = useSyncExternalStore(subscribeAttempts, readFailedAttempts, () => 0);
  const [captcha, setCaptcha] = useState<{ a: number; b: number; answer: number } | null>(null);
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const captchaInputRef = useRef<HTMLInputElement>(null);
  const reduced = usePrefersReducedMotion();
  const router = useRouter();

  // Once the (restored or live) failed-attempt count reaches the threshold,
  // make sure a captcha exists. Runs after hydration so the SSR markup (which
  // shows no captcha) stays identical and avoids a mismatch; the set is
  // deferred to a rAF so it isn't a synchronous setState in the effect body.
  useEffect(() => {
    if (failedAttempts < 2) return;
    const raf = requestAnimationFrame(() =>
      setCaptcha((prev) => (prev === null ? generateCaptcha() : prev)),
    );
    return () => cancelAnimationFrame(raf);
  }, [failedAttempts]);

  // Fokus aufs CAPTCHA-Feld, sobald es erscheint.
  useEffect(() => {
    if (captcha !== null) captchaInputRef.current?.focus();
  }, [captcha]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCaptchaError(null);

    // Validate CAPTCHA if shown
    if (captcha !== null) {
      const userAnswer = parseInt(captchaInput, 10);
      if (isNaN(userAnswer) || userAnswer !== captcha.answer) {
        setCaptchaError("Falsche Antwort. Bitte versuche es erneut.");
        // Regenerate CAPTCHA on wrong answer
        setCaptcha(generateCaptcha());
        setCaptchaInput("");
        return;
      }
    }

    setIsLoading(true);

    try {
      // better-auth's canonical endpoint — it is the throttled one
      // (auth.rateLimit), so no separate guarded route can be bypassed.
      const res = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const newCount = failedAttempts + 1;
        setFailedAttemptsStore(newCount);

        if (newCount >= 2 && captcha === null) {
          setCaptcha(generateCaptcha());
          setCaptchaInput("");
        } else if (captcha !== null) {
          // Regenerate for next attempt
          setCaptcha(generateCaptcha());
          setCaptchaInput("");
        }

        // better-auth errors: { code, message }; 429: { message }.
        setError(friendlyAuthError(data?.code ?? data?.message));
        return;
      }

      // Success — clear failed attempts
      setFailedAttemptsStore(null);
      // Read here, not via useSearchParams(): this runs in a submit handler,
      // so it needs no Suspense boundary around the form.
      router.push(safeNext(new URLSearchParams(window.location.search).get("next")));
    } catch (error) {
      console.error("[login] sign-in request failed", error);
      setError(friendlyAuthError("network"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Anmelden</CardTitle>
          <CardDescription>
            Gib deine E-Mail-Adresse ein, um dich anzumelden.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin}>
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
                  aria-describedby={error ? "login-error" : undefined}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <PasswordField
                id="password"
                label="Passwort"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                disabled={isLoading}
                invalid={!!error}
                describedBy={error ? "login-error" : undefined}
                trailing={
                  <Link
                    href="/auth/forgot-password"
                    className="inline-block text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-accent-ink hover:underline"
                  >
                    Passwort vergessen?
                  </Link>
                }
              />

              {/* Math CAPTCHA — shown after 2 failed attempts */}
              {captcha !== null && (
                <div
                  className={cn(
                    "rounded-md border border-border bg-secondary p-4",
                    !reduced && "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1",
                  )}
                >
                  <p className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                    <span className="h-3 w-1 rounded-full bg-accent" aria-hidden />
                    Sicherheitsabfrage
                  </p>
                  <p className="mb-3 text-sm text-muted-foreground">
                    Bitte rechne: {captcha.a} + {captcha.b} =
                  </p>
                  <Input
                    ref={captchaInputRef}
                    type="number"
                    placeholder="Ergebnis"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    disabled={isLoading}
                    aria-invalid={captchaError ? true : undefined}
                    aria-describedby={captchaError ? "captcha-error" : undefined}
                    className="max-w-[120px]"
                    required
                  />
                  {captchaError && (
                    <p
                      id="captcha-error"
                      role="alert"
                      aria-live="assertive"
                      className="mt-2 text-sm text-destructive"
                    >
                      {captchaError}
                    </p>
                  )}
                </div>
              )}

              {error && <AuthError id="login-error" message={error} />}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <span className="inline-flex items-center gap-2">
                    <ButtonSpinner />
                    Anmeldung läuft…
                  </span>
                ) : (
                  "Anmelden"
                )}
              </Button>
            </div>
            {!hideSignUpLink && (
              <div className="mt-4 text-center text-sm text-muted-foreground">
                Noch kein Konto?{" "}
                <Link
                  href="/auth/sign-up"
                  className="text-primary underline underline-offset-4 transition-colors hover:text-accent-ink"
                >
                  Registrieren
                </Link>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
