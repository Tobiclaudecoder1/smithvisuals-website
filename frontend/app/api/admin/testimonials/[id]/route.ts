import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  updateTestimonial,
  deleteTestimonial,
} from "@/lib/testimonials/repository";


export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
    const { id } = await params;
    const body = await request.json();
    const data = await updateTestimonial(id, body);
    return NextResponse.json({ ok: true, data });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update testimonial";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
    const { id } = await params;
    await deleteTestimonial(id);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete testimonial";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
