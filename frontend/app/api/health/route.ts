/**
 * Lightweight health-check endpoint used by Docker / nginx / load balancers.
 * Must respond quickly — no DB calls, no heavy logic.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { status: "ok", ts: Date.now() },
    { status: 200 }
  );
}
