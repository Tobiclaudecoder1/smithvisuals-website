import { auth } from "@/lib/auth/auth";
import { toNextJsHandler } from "better-auth/next-js";

// Single entry point for auth. There used to be a hand-written /api/auth/login
// carrying the IP rate limit — it was a paper wall: /api/auth/sign-in/email on
// this catch-all reached the same credentials check unthrottled. The limit now
// lives in `auth.rateLimit` (lib/auth/auth.ts), which runs inside this handler.
export const { GET, POST } = toNextJsHandler(auth.handler);
