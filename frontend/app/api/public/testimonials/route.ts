import { NextResponse } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  getActiveTestimonials,
  getFeaturedTestimonials,
} from "@/lib/testimonials/repository";

export async function GET(request: Request) {
  const config = await getModuleConfig();
  if (!config.testimonials) {
    return NextResponse.json(
      { error: "Testimonials module disabled" },
      { status: 404 },
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const featured = searchParams.get("featured");

    const data =
      featured === "true"
        ? await getFeaturedTestimonials()
        : await getActiveTestimonials();

    return NextResponse.json({ ok: true, data });
  } catch (err: unknown) {
    // Log the detail, return a fixed string — the message can carry SQL
    // text, column names and payload fragments.
    console.error("[public/testimonials] fetch failed:", err);
    return NextResponse.json({ error: "Failed to fetch testimonials" }, { status: 500 });
  }
}
