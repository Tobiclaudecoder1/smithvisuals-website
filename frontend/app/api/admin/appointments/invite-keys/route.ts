import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getInviteKeys, createInviteKey } from "@/lib/appointments/repository";


export async function GET() {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const keys = await getInviteKeys();
    return NextResponse.json({ ok: true, keys });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch invite keys";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const key = await createInviteKey(body);
    return NextResponse.json({ ok: true, key }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create invite key";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
