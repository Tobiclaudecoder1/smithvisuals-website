import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import {
  getEventInfoFields,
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
    const fields = await getEventInfoFields(id);
    return NextResponse.json(fields);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch info fields";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
