import { handleApiRequest } from "@/lib/api/handler";

type Ctx = { params: Promise<{ slug: string }> };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (req: Request, ctx: Ctx) => handleApiRequest(req, "addBlock", ctx.params);
