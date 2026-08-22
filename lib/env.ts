import "server-only";

import { z } from "zod";

/**
 * Environment parsing. Server-only — importing this from a client component is
 * a build error, which is the point: secrets should be impossible to leak into
 * the bundle by accident.
 *
 * Two kinds of validation, deliberately split:
 *
 * **Shape** is checked at module load. A malformed APP_BASE_URL is a mistake
 * however you are running, so it should fail as early and loudly as possible.
 *
 * **Dangerous configuration** — a production deployment still using the
 * development signing key, or AUTH_MODE=auth0 with no tenant — is checked at
 * request time via `assertRuntimeConfig`. It cannot be checked at module load,
 * because `next build` runs with NODE_ENV=production and evaluates every route
 * module while collecting page data. Throwing there would mean the project
 * could not be built at all without secrets, conflating "compile the bundle"
 * with "run it in production". Secrets belong to the deployment, not the build.
 */

const DEV_SECRET = "dev-only-insecure-secret-do-not-use-in-production-0000000";

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  AUTH_MODE: z.enum(["mock", "auth0"]).default("mock"),
  APP_BASE_URL: z.url().default("http://localhost:3000"),
  /** Signs the demo session cookie. Must be set for real deployments. */
  AUTH_SECRET: z.string().min(32).default(DEV_SECRET),

  // Only required when AUTH_MODE=auth0; enforced by assertRuntimeConfig.
  AUTH0_DOMAIN: z.string().min(1).optional(),
  AUTH0_CLIENT_ID: z.string().min(1).optional(),
  AUTH0_CLIENT_SECRET: z.string().min(1).optional(),
  AUTH0_SECRET: z.string().min(32).optional(),
  /** Optional even in auth0 mode: pins every login to one Organization. */
  AUTH0_ORGANIZATION: z.string().optional(),
});

function parseEnv() {
  const parsed = schema.safeParse(process.env);

  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration:\n${z.prettifyError(parsed.error)}`,
    );
  }

  return parsed.data;
}

export const env = parseEnv();

export type Env = typeof env;

/** True when the demo is running on the publicly-known development key. */
export function usingDevSecret(): boolean {
  return env.AUTH_SECRET === DEV_SECRET;
}

const REQUIRED_FOR_AUTH0 = [
  "AUTH0_DOMAIN",
  "AUTH0_CLIENT_ID",
  "AUTH0_CLIENT_SECRET",
  "AUTH0_SECRET",
] as const;

let asserted = false;

/**
 * Refuses to serve a request under a configuration that would be unsafe or
 * broken. Runs once per process, at request time — never during a build.
 */
export function assertRuntimeConfig(): void {
  if (asserted) return;

  if (env.NODE_ENV === "production" && usingDevSecret()) {
    throw new Error(
      "AUTH_SECRET is still the development value, which is published in this " +
        "repository — anyone could forge a session. Set a real one before " +
        "serving traffic. Generate it with: openssl rand -hex 32",
    );
  }

  if (env.AUTH_MODE === "auth0") {
    const missing = REQUIRED_FOR_AUTH0.filter((key) => !env[key]);
    if (missing.length > 0) {
      throw new Error(
        `AUTH_MODE=auth0 but the tenant is not configured. Missing: ${missing.join(", ")}. ` +
          "See the setup checklist in the README.",
      );
    }
  }

  asserted = true;
}
