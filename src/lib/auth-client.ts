"use client";

import { createAuthClient } from "better-auth/react";

/** Better Auth in the browser: talks to /api/auth on the current origin and manages the session cookie. */
export const authClient = createAuthClient();
