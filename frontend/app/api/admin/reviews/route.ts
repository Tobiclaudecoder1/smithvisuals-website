import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getReviews, getReviewStats } from "@/lib/testimonials/repository";


export async function GET(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = await getModuleConfig();
  if (!config.testimonials) {
    return NextResponse.json(
      { error: "Testimonials module disabled" },
      { status: 404 },
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || undefined;
    const target_type = searchParams.get("target_type") || undefined;

    const [data, stats] = await Promise.all([
      getReviews({ status, target_type }),
      getReviewStats(),
    ]);

    return NextResponse.json({ ok: true, data, stats });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch reviews";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
