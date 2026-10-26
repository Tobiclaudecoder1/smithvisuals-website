import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import {
  getEventRegistrationFormFields,
  setEventRegistrationFormFields,
} from "@/lib/events/repository";


export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const fields = await getEventRegistrationFormFields(id);
    return NextResponse.json({ ok: true, fields });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch form fields";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { fields } = body;

    if (!Array.isArray(fields)) {
      return NextResponse.json(
        { error: "fields must be an array" },
        { status: 400 },
      );
    }

    const saved = await setEventRegistrationFormFields(id, fields);
    return NextResponse.json({ ok: true, fields: saved });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to save form fields";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
