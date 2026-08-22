import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `server-only` throws when resolved outside a server context, which is its
// entire job. Stubbing it lets the module under test be imported here.
vi.mock("server-only", () => ({}));

const DEV_SECRET = "dev-only-insecure-secret-do-not-use-in-production-0000000";
const REAL_SECRET = "a".repeat(64);

const AUTH0_VARS = {
  AUTH0_DOMAIN: "tenant.us.auth0.com",
  AUTH0_CLIENT_ID: "client-id",
  AUTH0_CLIENT_SECRET: "client-secret",
  AUTH0_SECRET: "b".repeat(64),
};

/**
 * `env` is parsed at module load and `assertRuntimeConfig` memoises itself, so
 * every case needs a fresh module registry.
 */
async function loadEnv(vars: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(vars)) {
    if (value === undefined) {
      vi.stubEnv(key, "");
      delete process.env[key];
    } else {
      vi.stubEnv(key, value);
    }
  }
  return import("@/lib/env");
}

beforeEach(() => {
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("environment shape", () => {
  it("parses with no configuration at all", async () => {
    const { env } = await loadEnv({});
    expect(env.AUTH_MODE).toBe("mock");
    expect(env.APP_BASE_URL).toBe("http://localhost:3000");
  });

  it("rejects a malformed base URL at import time", async () => {
    await expect(loadEnv({ APP_BASE_URL: "not-a-url" })).rejects.toThrow(
      /Invalid environment configuration/,
    );
  });

  it("rejects a too-short AUTH_SECRET", async () => {
    await expect(loadEnv({ AUTH_SECRET: "short" })).rejects.toThrow(
      /Invalid environment configuration/,
    );
  });
});

describe("assertRuntimeConfig", () => {
  /**
   * The regression this guards: the check used to run at module scope, which
   * meant `next build` — which sets NODE_ENV=production — could not complete
   * without deployment secrets. Importing must stay safe; only serving a
   * request may throw.
   */
  it("does not throw merely on import in production", async () => {
    await expect(
      loadEnv({ NODE_ENV: "production", AUTH_SECRET: DEV_SECRET }),
    ).resolves.toBeDefined();
  });

  it("refuses to serve production on the published development secret", async () => {
    const { assertRuntimeConfig } = await loadEnv({
      NODE_ENV: "production",
      AUTH_SECRET: DEV_SECRET,
    });
    expect(() => assertRuntimeConfig()).toThrow(/AUTH_SECRET/);
  });

  it("allows production with a real secret", async () => {
    const { assertRuntimeConfig } = await loadEnv({
      NODE_ENV: "production",
      AUTH_SECRET: REAL_SECRET,
    });
    expect(() => assertRuntimeConfig()).not.toThrow();
  });

  it("allows development on the development secret", async () => {
    const { assertRuntimeConfig } = await loadEnv({
      NODE_ENV: "development",
      AUTH_SECRET: DEV_SECRET,
    });
    expect(() => assertRuntimeConfig()).not.toThrow();
  });

  it("names every missing Auth0 variable", async () => {
    const { assertRuntimeConfig } = await loadEnv({
      AUTH_MODE: "auth0",
      AUTH_SECRET: REAL_SECRET,
      AUTH0_DOMAIN: "tenant.us.auth0.com",
    });
    expect(() => assertRuntimeConfig()).toThrow(/AUTH0_CLIENT_ID/);
    expect(() => assertRuntimeConfig()).toThrow(/AUTH0_CLIENT_SECRET/);
  });

  it("accepts a fully configured tenant", async () => {
    const { assertRuntimeConfig } = await loadEnv({
      AUTH_MODE: "auth0",
      AUTH_SECRET: REAL_SECRET,
      ...AUTH0_VARS,
    });
    expect(() => assertRuntimeConfig()).not.toThrow();
  });

  it("treats AUTH0_ORGANIZATION as optional", async () => {
    const { assertRuntimeConfig } = await loadEnv({
      AUTH_MODE: "auth0",
      AUTH_SECRET: REAL_SECRET,
      ...AUTH0_VARS,
    });
    expect(() => assertRuntimeConfig()).not.toThrow();
  });
});
