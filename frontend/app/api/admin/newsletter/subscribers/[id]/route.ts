import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { updateSubscriber, deleteSubscriber } from "@/lib/newsletter/repository";


export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await getModuleConfig()).newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  try {
    const result = await updateSubscriber(Number(id), body);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update subscriber";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await getModuleConfig()).newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  const { id } = await params;

  try {
    const result = await deleteSubscriber(Number(id));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete subscriber";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
