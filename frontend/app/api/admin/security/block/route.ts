import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { blockIp } from "@/lib/security/rate-limit";


export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { ip?: string; route?: string; hours?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { ip, route, hours = 24 } = body;
  if (!ip || !route) {
    return NextResponse.json(
      { error: "IP address and route are required." },
      { status: 400 },
    );
  }

  const durationSeconds = hours * 3600;
  await blockIp(ip, route, durationSeconds);
  return NextResponse.json({ ok: true });
}
