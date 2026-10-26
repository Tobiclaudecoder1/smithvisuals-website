import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AuthBrand } from "@/components/site/auth-brand";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { canSendMail, getSmtpConfigFromDb } from "@/lib/email/smtp";

/**
 * Don't tell people to check an inbox nothing was sent to. With SMTP off (the
 * shipped default) sign-up auto-signs-in and `requireEmailVerification:false`
 * means there is nothing to confirm — so say that instead.
 */
export default async function Page() {
  const smtpEnabled = canSendMail(await getSmtpConfigFromDb());

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <AuthBrand />
          <Card>
            <CardHeader>
              <div className="mb-1 flex justify-center">
                <CheckCircle2
                  className="h-12 w-12 text-accent"
                  aria-hidden
                  strokeWidth={1.75}
                />
              </div>
              <CardTitle className="text-center text-2xl">
                Vielen Dank für deine Registrierung!
              </CardTitle>
              <CardDescription className="text-center">
                {smtpEnabled
                  ? "Bitte bestätige deine E-Mail-Adresse"
                  : "Dein Konto ist sofort nutzbar"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-center text-sm text-muted-foreground">
                {smtpEnabled
                  ? "Deine Registrierung war erfolgreich. Bitte prüfe dein E-Mail-Postfach und bestätige dein Konto."
                  : "Deine Registrierung war erfolgreich. Auf diesem Server ist kein E-Mail-Versand konfiguriert, es kommt also keine Bestätigungsmail — du bist bereits angemeldet."}
              </p>
              <Button asChild className="w-full">
                <Link href={smtpEnabled ? "/auth/login" : "/my-profile"}>
                  {smtpEnabled ? "Zum Login" : "Zu meinem Profil"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
