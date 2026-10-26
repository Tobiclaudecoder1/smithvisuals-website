"use client";

import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

// Same-origin — baseURL is inferred from window.location.
export const authClient = createAuthClient({ plugins: [adminClient()] });
