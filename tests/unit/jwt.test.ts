import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { decodeJwt, describeClaim } from "@/lib/jwt/decode";
import {
  createPkcePair,
  generateCodeChallenge,
  generateCodeVerifier,
} from "@/lib/jwt/pkce";

/** Independent implementation, so the test does not just re-run the code. */
function referenceChallenge(verifier: string): string {
  return createHash("sha256")
    .update(verifier)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

describe("PKCE", () => {
  it("produces a challenge that is genuinely SHA-256 of the verifier", async () => {
    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallenge(verifier);
    expect(challenge).toBe(referenceChallenge(verifier));
  });

  it("produces base64url output with no padding", async () => {
    const { verifier, challenge } = await createPkcePair();
    for (const value of [verifier, challenge]) {
      expect(value).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(value).not.toContain("=");
    }
  });

  it("meets the RFC 7636 length floor of 43 characters", () => {
    expect(generateCodeVerifier().length).toBeGreaterThanOrEqual(43);
  });

  it("does not repeat itself", async () => {
    const pairs = await Promise.all(
      Array.from({ length: 25 }, () => createPkcePair()),
    );
    const verifiers = new Set(pairs.map((p) => p.verifier));
    const states = new Set(pairs.map((p) => p.state));
    expect(verifiers.size).toBe(25);
    expect(states.size).toBe(25);
  });
});

describe("decodeJwt", () => {
  // header: {"alg":"HS256","typ":"JWT"} payload: {"sub":"abc","exp":1}
  const token =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhYmMiLCJleHAiOjF9.sig";

  it("splits and decodes the three segments", () => {
    const decoded = decodeJwt(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.header).toMatchObject({ alg: "HS256", typ: "JWT" });
    expect(decoded?.payload).toMatchObject({ sub: "abc", exp: 1 });
    expect(decoded?.signature).toBe("sig");
  });

  it("tolerates surrounding whitespace", () => {
    expect(decodeJwt(`  ${token}  `)).not.toBeNull();
  });

  it("returns null for things that are not JWTs", () => {
    expect(decodeJwt("")).toBeNull();
    expect(decodeJwt("not-a-token")).toBeNull();
    expect(decodeJwt("only.two")).toBeNull();
    expect(decodeJwt("a.b.c.d")).toBeNull();
    expect(decodeJwt("!!!.!!!.!!!")).toBeNull();
  });

  it("does not throw on malformed base64", () => {
    expect(() => decodeJwt("###.###.###")).not.toThrow();
  });
});

describe("describeClaim", () => {
  it("explains standard OIDC claims", () => {
    expect(describeClaim("sub")).toContain("Subject");
    expect(describeClaim("exp")).toContain("Expiry");
  });

  it("recognises namespaced custom claims", () => {
    expect(describeClaim("https://gatehouse.dev/roles")).toContain(
      "namespaced",
    );
  });

  it("falls back for unknown claims", () => {
    expect(describeClaim("wat")).toContain("custom claim");
  });
});
