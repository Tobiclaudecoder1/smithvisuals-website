import { NextResponse } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  getApprovedReviews,
  createReview,
} from "@/lib/testimonials/repository";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import * as input from "@/lib/security/input";

/** Mirrors ReviewRow["target_type"]; a public caller must not invent new ones. */
const REVIEW_TARGETS = ["general", "service", "event", "product", "page"] as const;
type ReviewTarget = (typeof REVIEW_TARGETS)[number];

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
    const targetType = searchParams.get("target_type") || undefined;
    const targetId = searchParams.get("target_id") || undefined;

    const data = await getApprovedReviews(targetType, targetId);
    // Explicit allow-list: the row also carries the submitter's `email`,
    // `user_id` and the internal `admin_note`. The old reviews_public_read RLS
    // policy was row-level only and leaked those to anon too; do not carry that
    // over. Everything below is content the reviewer wrote to be published.
    return NextResponse.json({
      ok: true,
      data: data.map((r) => ({
        id: r.id,
        name: r.name,
        avatar_url: r.avatar_url,
        title: r.title,
        content: r.content,
        rating: r.rating,
        target_type: r.target_type,
        target_id: r.target_id,
        target_label: r.target_label,
        is_featured: r.is_featured,
        created_at: r.created_at,
      })),
    });
  } catch (err: unknown) {
    console.error("[public/reviews] fetch failed:", err);
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const config = await getModuleConfig();
  if (!config.testimonials) {
    return NextResponse.json(
      { error: "Testimonials module disabled" },
      { status: 404 },
    );
  }

  const parsed = await input.readJsonBody<Record<string, unknown>>(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body ?? {};

  let name: string;
  let email: string | null;
  let title: string | null;
  let content: string;
  let targetType: ReviewTarget;
  let targetId: string | null;
  let targetLabel: string | null;
  try {
    name = input.text(body.name, "name", { max: 120, required: true })!;
    email = body.email == null || body.email === "" ? null : input.email(body.email);
    title = input.text(body.title, "title", { max: 200 });
    content = input.text(body.content, "content", { max: 5000, required: true })!;
    const rawTarget = input.text(body.target_type, "target_type", { max: 64 }) ?? "general";
    if (!REVIEW_TARGETS.includes(rawTarget as ReviewTarget)) {
      throw new input.InvalidInput(
        `Feld "target_type" muss eines von: ${REVIEW_TARGETS.join(", ")} sein.`,
      );
    }
    targetType = rawTarget as ReviewTarget;
    targetId = input.text(body.target_id, "target_id", { max: 64 });
    targetLabel = input.text(body.target_label, "target_label", { max: 200 });
  } catch (error) {
    const response = input.invalidInputResponse(error);
    if (response) return response;
    throw error;
  }

  const rating = body.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "Rating must be a number between 1 and 5" },
      { status: 400 },
    );
  }

  // The reviewed THING is the scarce, non-rotatable target: astroturfing one
  // service means posting about that service over and over, whatever IP or
  // display name the caller claims.
  const limited = await rateLimitGuard({
    route: "public/reviews",
    maxAttempts: 5,
    windowSeconds: 600,
    blockDurationSeconds: 1800,
    headers: request.headers,
    subject: `review:${targetType}:${targetId ?? "-"}`,
  });
  if (limited) return limited;

  try {
    const data = await createReview({
      name,
      email,
      title,
      content,
      rating,
      target_type: targetType,
      target_id: targetId,
      target_label: targetLabel,
      user_id: null,
      avatar_url: null,
    });

    return NextResponse.json({ ok: true, data }, { status: 201 });
  } catch (err: unknown) {
    console.error("[public/reviews] submit failed:", err);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
