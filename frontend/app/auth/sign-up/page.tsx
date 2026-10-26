import Loading from "@/components/layout/loading";
import { SignUpForm } from "@/components/core/sign-up-form";
import { AuthBrand } from "@/components/site/auth-brand";
import { getAuthConfig } from "@/lib/auth/auth-store";
import { auth } from "@/lib/auth/auth";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";

type SignUpResult = {
  error?: string | null;
  redirectTo?: string;
};

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <AuthBrand />
        <Suspense
          fallback={
            <Loading label="Registrierung wird geprüft…" animation="spinner" />
          }
        >
          <SignUpContent />
        </Suspense>
      </div>
    </div>
  );
}

async function SignUpContent() {
  await connection();

  const authConfig = await getAuthConfig();

  if (authConfig.registrationDisabled) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-bold">Registrierung deaktiviert</h1>
        <p className="text-sm text-muted-foreground">
          Die Registrierung ist derzeit nicht verfügbar.
        </p>
        <Link
          href="/auth/login"
          className="inline-block text-sm text-primary underline underline-offset-4 hover:text-primary/80"
        >
          Zum Login
        </Link>
      </div>
    );
  }

  async function handleSignUp(
    email: string,
    password: string,
  ): Promise<SignUpResult> {
    "use server";

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return { error: "Email and password are required." };
    }

    // Re-check server-side: the registration gate must not be decided by
    // anything the client sent.
    const config = await getAuthConfig();
    if (config.registrationDisabled) {
      return { error: "Die Registrierung ist derzeit nicht verfügbar." };
    }

    try {
      // better-auth requires a name; no field for it in this form.
      await auth.api.signUpEmail({
        body: { email: normalizedEmail, password, name: normalizedEmail },
      });
    } catch (error: unknown) {
      return {
        error: error instanceof Error ? error.message : "Sign-up failed.",
      };
    }

    // Deliberately no admin bootstrap here — this creates a plain user, always.
    // Admin rights come only from /setup with the setup key (lib/auth/setup.ts).
    return { redirectTo: "/auth/sign-up-success" };
  }

  return <SignUpForm onSignUp={handleSignUp} />;
}
