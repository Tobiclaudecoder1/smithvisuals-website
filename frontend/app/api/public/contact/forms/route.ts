import { NextResponse } from "next/server";
import { getContactFormByKey, listContactForms } from "@/lib/contact/repository";
import { normalizeContactFormKey } from "@/lib/contact/utils";
import { rateLimitGuard } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  // Ein Besucher, der eine Seite mit Kontaktformular oeffnet, fragt hier genau
  // einmal an (contact-form-view-1.tsx). Die Grenze liegt entsprechend hoch —
  // sie soll die Schleife treffen, nicht den Besucher.
  const limited = await rateLimitGuard({
    route: "public/contact/forms",
    maxAttempts: 60,
    windowSeconds: 60,
    blockDurationSeconds: 300,
    headers: request.headers,
    message: "Zu viele Anfragen",
  });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const rawKey = searchParams.get("key");

  try {
    if (rawKey) {
      const form = await getContactFormByKey(normalizeContactFormKey(rawKey), true);

      if (!form) {
        return NextResponse.json({ error: "Form not found." }, { status: 404 });
      }

      return NextResponse.json({ ok: true, data: form });
    }

    const forms = await listContactForms();
    const activeForms = forms.filter((form) => form.is_active);
    return NextResponse.json({ ok: true, data: activeForms });
  } catch (error) {
    // Detail ins Log, feste Meldung nach aussen — dieselbe Regel wie in
    // /api/public/search. Eine durchgereichte Fehlermeldung traegt hier
    // Tabellen- und Spaltennamen an einen anonymen Aufrufer.
    console.error("[public/contact/forms] load failed:", error);
    return NextResponse.json(
      { error: "Failed to load contact form templates." },
      { status: 500 },
    );
  }
}
