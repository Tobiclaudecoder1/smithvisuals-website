// GET /api/admin/preview/component?key=hero_1&props={"title":"test"}
// Returns JSON with resolved props for a component, merging stored defaults with
// the provided overrides. Requires an authenticated admin session.

import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { db } from "@/lib/db/client";
import { components } from "@/lib/db/schema/components";
import { resolveComponentSchema } from "@/lib/site/schemas";
import { normalizeJsonObject } from "@/lib/page-builder/props-helpers";

export async function GET(request: Request) {
  // 1. Auth check — require an admin session
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Parse query params
  const { searchParams } = new URL(request.url);
  const componentKey = searchParams.get("key");
  const rawProps = searchParams.get("props");

  if (!componentKey) {
    return NextResponse.json(
      { error: "Missing required query parameter: key" },
      { status: 400 },
    );
  }

  // 3. Parse the override props
  let overrideProps: Record<string, unknown> = {};
  if (rawProps) {
    try {
      const parsed = JSON.parse(rawProps) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        overrideProps = parsed as Record<string, unknown>;
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON in 'props' query parameter." },
        { status: 400 },
      );
    }
  }

  // 4. Fetch component defaults + schema from database
  let defaultProps: Record<string, unknown> = {};
  let schema: Record<string, unknown> = {};

  // AUTHZ: was `createAdminClient()` (service role, RLS bypassed). The gate is
  // the requireAdminApiAuth() above — unchanged by this port.
  try {
    const [row] = await db
      .select({
        defaultProps: components.defaultProps,
        propsSchema: components.propsSchema,
      })
      .from(components)
      .where(eq(components.key, componentKey))
      .limit(1);

    if (row) {
      defaultProps = normalizeJsonObject(row.defaultProps);
      schema = resolveComponentSchema(componentKey, row.propsSchema, defaultProps);
    }
  } catch (err) {
    console.error("[Preview] Failed to load component", componentKey, err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch component." },
      { status: 500 },
    );
  }

  // 5. Merge: defaultProps + overrides
  const resolvedProps: Record<string, unknown> = {
    ...defaultProps,
    ...overrideProps,
  };

  return NextResponse.json({
    componentKey,
    resolvedProps,
    defaultProps,
    schema,
  });
}
