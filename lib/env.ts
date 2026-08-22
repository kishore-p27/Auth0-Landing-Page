import "server-only";

import { z } from "zod";

/**
 * Environment parsing. Server-only — importing this from a client component is
 * a build error, which is the point: secrets should be impossible to leak into
 * the bundle by accident.
 *
 * In `mock` mode nothing external is required, so the app runs on a fresh clone
 * with no .env file at all. In `auth0` mode the Auth0 variables become
 * mandatory and the app fails fast at boot rather than at first login.
 */

const DEV_SECRET = "dev-only-insecure-secret-do-not-use-in-production-0000000";

const base = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  AUTH_MODE: z.enum(["mock", "auth0"]).default("mock"),
  APP_BASE_URL: z.string().url().default("http://localhost:3000"),
  /** Signs the demo session cookie. Must be set for real deployments. */
  AUTH_SECRET: z.string().min(32).default(DEV_SECRET),
});

const auth0Schema = z.object({
  AUTH0_DOMAIN: z.string().min(1),
  AUTH0_CLIENT_ID: z.string().min(1),
  AUTH0_CLIENT_SECRET: z.string().min(1),
  AUTH0_SECRET: z.string().min(32),
  /** Optional: pins every login to a single Auth0 Organization. */
  AUTH0_ORGANIZATION: z.string().optional(),
});

function parseEnv() {
  const parsed = base.safeParse(process.env);

  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration:\n${z.prettifyError(parsed.error)}`,
    );
  }

  const env = parsed.data;

  if (env.NODE_ENV === "production" && env.AUTH_SECRET === DEV_SECRET) {
    throw new Error(
      "AUTH_SECRET must be set to a real value in production. Generate one with: openssl rand -hex 32",
    );
  }

  if (env.AUTH_MODE === "auth0") {
    const auth0 = auth0Schema.safeParse(process.env);
    if (!auth0.success) {
      throw new Error(
        `AUTH_MODE=auth0 but Auth0 configuration is incomplete:\n${z.prettifyError(auth0.error)}`,
      );
    }
    return { ...env, ...auth0.data, auth0Configured: true as const };
  }

  return { ...env, auth0Configured: false as const };
}

export const env = parseEnv();

export type Env = typeof env;
