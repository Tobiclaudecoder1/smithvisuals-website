import { NextResponse } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import { listCategories } from "@/lib/newsletter/repository";

export async function GET() {
  const config = await getModuleConfig();
  if (!config.newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  try {
    const categories = await listCategories();
    return NextResponse.json({ ok: true, data: categories });
  } catch (err) {
    console.error("[public/newsletter/categories] list failed", err);
    return NextResponse.json({ ok: false, data: [] });
  }
}
