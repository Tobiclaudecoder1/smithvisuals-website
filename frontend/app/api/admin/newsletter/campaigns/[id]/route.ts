import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getCampaignById, updateCampaign, deleteCampaign } from "@/lib/newsletter/repository";


export async function GET(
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
    const campaign = await getCampaignById(Number(id));
    if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true, campaign });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch campaign";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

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
    const result = await updateCampaign(Number(id), body);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update campaign";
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
    const result = await deleteCampaign(Number(id));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete campaign";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
