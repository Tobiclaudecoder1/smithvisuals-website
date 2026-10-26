import { handleApiRequest } from "@/lib/api/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: Request) => handleApiRequest(req, "listPages");
export const POST = (req: Request) => handleApiRequest(req, "createPage");
