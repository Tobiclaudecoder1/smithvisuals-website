import { handleApiRequest } from "@/lib/api/handler";

type Ctx = { params: Promise<{ slug: string; blockId: string }> };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PATCH = (req: Request, ctx: Ctx) => handleApiRequest(req, "updateBlockProps", ctx.params);
export const DELETE = (req: Request, ctx: Ctx) => handleApiRequest(req, "removeBlock", ctx.params);
