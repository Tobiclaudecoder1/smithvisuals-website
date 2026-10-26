import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AuthBrand } from "@/components/site/auth-brand";
import Link from "next/link";
import { Suspense } from "react";

/** Mappt rohe Fehlercodes/-meldungen auf lesbare deutsche Texte. */
function friendlyErrorMessage(raw?: string): string {
  const code = (raw ?? "").toLowerCase();

  if (!code.trim()) return "Es ist ein unbekannter Fehler aufgetreten.";
  if (code.includes("expired") || code.includes("otp_expired")) {
    return "Der Link ist abgelaufen. Bitte fordere einen neuen an.";
  }
  if (code.includes("access_denied") || code.includes("denied")) {
    return "Der Zugriff wurde verweigert. Bitte versuche es erneut.";
  }
  if (code.includes("invalid") || code.includes("bad_request")) {
    return "Der Link ist ungültig oder wurde bereits verwendet.";
  }
  if (code.includes("no code") || code.includes("missing")) {
    return "Es fehlen erforderliche Informationen für die Anmeldung.";
  }
  return "Bei der Anmeldung ist ein Fehler aufgetreten. Bitte versuche es erneut.";
}

async function ErrorContent({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {friendlyErrorMessage(params?.error)}
      </p>
      {params?.error ? (
        <p className="font-mono text-xs text-muted-foreground/70">
          Fehlercode: {params.error}
        </p>
      ) : null}
    </div>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <AuthBrand />
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">
                Etwas ist schiefgelaufen
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Suspense>
                <ErrorContent searchParams={searchParams} />
              </Suspense>
              <Button asChild className="w-full">
                <Link href="/auth/login">Zurück zum Login</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
