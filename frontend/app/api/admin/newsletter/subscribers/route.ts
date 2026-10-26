import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  listSubscribers,
  getSubscriberCount,
} from "@/lib/newsletter/repository";


export async function GET(req: NextRequest) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await getModuleConfig()).newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const category = searchParams.get("category") ?? undefined;

  try {
    const [subscribers, totalCount, activeCount] = await Promise.all([
      listSubscribers({ status, search, category }),
      getSubscriberCount(),
      getSubscriberCount("active"),
    ]);

    return NextResponse.json({
      ok: true,
      subscribers,
      counts: {
        total: totalCount,
        active: activeCount,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch subscribers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
