import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { revalidateContactRoutes } from "@/lib/contact/cache";
import { getContactFormByKey } from "@/lib/contact/repository";
import { normalizeContactFormKey, normalizeFields } from "@/lib/contact/utils";
import { parseEmailSettings } from "@/lib/contact/utils";
import { db } from "@/lib/db/client";
import { contactFormTemplates } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

type SaveTemplateBody = {
  key?: string;
  name?: string;
  description?: string;
  submitLabel?: string;
  successMessage?: string;
  fields?: unknown;
  isActive?: boolean;
  sortOrder?: number;
  emailSettings?: unknown;
};


export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key } = await params;
  const normalizedKey = normalizeContactFormKey(key);
  const form = await getContactFormByKey(normalizedKey, false);

  if (!form) {
    return NextResponse.json({ error: "Form template not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, form });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: SaveTemplateBody;
  try {
    payload = (await request.json()) as SaveTemplateBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { key } = await params;
  const normalizedKey = normalizeContactFormKey(payload.key ?? key);

  if (!normalizedKey || !/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(normalizedKey)) {
    return NextResponse.json(
      { error: "Invalid key. Use lowercase letters, numbers, dash or underscore." },
      { status: 400 },
    );
  }

  const name =
    typeof payload.name === "string" && payload.name.trim().length > 0
      ? payload.name.trim()
      : normalizedKey;
  const description =
    typeof payload.description === "string" ? payload.description.trim() : "";
  const submitLabel =
    typeof payload.submitLabel === "string" && payload.submitLabel.trim().length > 0
      ? payload.submitLabel.trim()
      : "Anfrage senden";
  const successMessage =
    typeof payload.successMessage === "string" && payload.successMessage.trim().length > 0
      ? payload.successMessage.trim()
      : "Danke! Wir melden uns schnellstmöglich bei dir.";
  const sortOrder = Number.isFinite(payload.sortOrder) ? Number(payload.sortOrder) : 0;
  const normalizedFields = normalizeFields(payload.fields);

  if (normalizedFields.length === 0) {
    return NextResponse.json(
      { error: "At least one valid field is required." },
      { status: 400 },
    );
  }

  const emailSettings = parseEmailSettings(payload.emailSettings);

  const values = {
    key: normalizedKey,
    name,
    description: description || null,
    submitLabel,
    successMessage,
    fields: normalizedFields,
    isActive: payload.isActive !== false,
    sortOrder,
    emailSettings,
  };

  // Read-then-write instead of ON CONFLICT (key) — the plain-Postgres
  // schema is missing the legacy `contact_form_templates_key_uidx` unique index,
  // so a real upsert has nothing to conflict on. Swap to onConflictDoUpdate once
  // that index is restored.
  let saved: { key: string } | undefined;
  try {
    const [existing] = await db
      .select({ id: contactFormTemplates.id })
      .from(contactFormTemplates)
      .where(eq(contactFormTemplates.key, normalizedKey))
      .limit(1);

    [saved] = existing
      ? await db
          .update(contactFormTemplates)
          .set({ ...values, updatedAt: new Date() })
          .where(eq(contactFormTemplates.id, existing.id))
          .returning({ key: contactFormTemplates.key })
      : await db
          .insert(contactFormTemplates)
          .values(values)
          .returning({ key: contactFormTemplates.key });
  } catch (error) {
    console.error("[contact] failed to save contact form template:", error);
  }

  if (!saved) {
    return NextResponse.json(
      { error: "Failed to save contact form template." },
      { status: 500 },
    );
  }

  revalidateContactRoutes();

  return NextResponse.json({ ok: true, key: saved.key });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key } = await params;
  const normalizedKey = normalizeContactFormKey(key);

  let body: { isActive?: boolean };
  try {
    body = (await request.json()) as { isActive?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  try {
    await db
      .update(contactFormTemplates)
      .set({ isActive: body.isActive ?? false, updatedAt: new Date() })
      .where(eq(contactFormTemplates.key, normalizedKey));
  } catch (error) {
    console.error("[contact] failed to toggle contact form template:", error);
    return NextResponse.json({ error: "Failed to update template." }, { status: 500 });
  }

  revalidateContactRoutes();
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key } = await params;
  const normalizedKey = normalizeContactFormKey(key);

  try {
    await db
      .delete(contactFormTemplates)
      .where(eq(contactFormTemplates.key, normalizedKey));
  } catch (error) {
    console.error("[contact] failed to delete contact form template:", error);
    return NextResponse.json({ error: "Failed to delete template." }, { status: 500 });
  }

  revalidateContactRoutes();
  return NextResponse.json({ ok: true });
}
