import { handleApiRequest } from "@/lib/api/handler";

type Ctx = { params: Promise<{ slug: string }> };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request, ctx: Ctx) => handleApiRequest(req, "getPage", ctx.params);
export const PATCH = (req: Request, ctx: Ctx) => handleApiRequest(req, "updatePageProps", ctx.params);
