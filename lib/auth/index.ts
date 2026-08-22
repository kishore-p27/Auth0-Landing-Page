import "server-only";

import { env } from "@/lib/env";

import { Auth0AuthProvider } from "./auth0";
import { MockAuthProvider } from "./mock";
import type { AuthProvider } from "./provider";

/**
 * Chooses the provider once, at module load, from AUTH_MODE.
 *
 * This is the entire cost of moving from the demo to a real tenant: set the
 * Auth0 environment variables and flip AUTH_MODE to `auth0`. No consumer of
 * `auth` changes, because both providers satisfy the same interface and emit
 * the same `Session` shape.
 */
export const auth: AuthProvider =
  env.AUTH_MODE === "auth0" ? new Auth0AuthProvider() : new MockAuthProvider();

export { type AuthProvider } from "./provider";
export * from "./types";
