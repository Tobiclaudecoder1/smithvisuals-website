import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getBlockedIps } from "@/lib/security/rate-limit";


export async function GET() {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const blocked = await getBlockedIps();
  return NextResponse.json({ blocked });
}
