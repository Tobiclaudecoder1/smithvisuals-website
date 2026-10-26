import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  getTestimonials,
  createTestimonial,
} from "@/lib/testimonials/repository";


export async function GET() {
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
    const data = await getTestimonials();
    return NextResponse.json({ ok: true, data });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch testimonials";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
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
    const body = await request.json();
    const data = await createTestimonial(body);
    return NextResponse.json({ ok: true, data }, { status: 201 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to create testimonial";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
