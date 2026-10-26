import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { listAllCategories, createCategory } from "@/lib/newsletter/repository";


export async function GET() {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await getModuleConfig()).newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  try {
    const categories = await listAllCategories();
    return NextResponse.json({ ok: true, categories });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch categories";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await getModuleConfig()).newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  try {
    const body = await req.json();
    const result = await createCategory(body);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
    return NextResponse.json({ ok: true, category: result.data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create category";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
