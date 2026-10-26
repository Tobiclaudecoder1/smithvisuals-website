import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getRecentAttempts } from "@/lib/security/rate-limit";


export async function GET() {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const activity = await getRecentAttempts(100);
  return NextResponse.json({ activity });
}
