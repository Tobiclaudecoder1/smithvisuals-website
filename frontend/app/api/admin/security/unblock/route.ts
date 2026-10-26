import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { unblockIp } from "@/lib/security/rate-limit";


export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { ip?: string; route?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { ip, route } = body;
  if (!ip) {
    return NextResponse.json({ error: "IP address is required." }, { status: 400 });
  }

  await unblockIp(ip, route);
  return NextResponse.json({ ok: true });
}
