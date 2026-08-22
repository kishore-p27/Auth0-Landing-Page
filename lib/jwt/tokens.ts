import "server-only";

import { SignJWT, jwtVerify } from "jose";

import { assertRuntimeConfig, env } from "@/lib/env";
import { ROLES_CLAIM, type Organization, type Role } from "@/lib/auth/types";

/**
 * Issues and verifies the demo session token.
 *
 * These are real HS256 JWTs signed with `jose` — the same library Auth0's own
 * SDK uses — so the token inspector in the UI is decoding an actual token, not
 * a hand-written string that merely looks like one. When AUTH_MODE flips to
 * `auth0`, real RS256 tokens from the tenant take their place and the inspector
 * keeps working unchanged.
 */

const ISSUER = "https://demo.gatehouse.dev/";
const AUDIENCE = "gatehouse-console";

/** Demo sessions are deliberately short so the expiry countdown is visible. */
export const SESSION_TTL_SECONDS = 60 * 60;

function secretKey(): Uint8Array {
  // Checked here as well as in the proxy: this is the actual moment of danger,
  // where a publicly-known key would be used to mint or trust a session.
  assertRuntimeConfig();
  return new TextEncoder().encode(env.AUTH_SECRET);
}

export interface DemoIdentity {
  sub: string;
  name: string;
  email: string;
  picture?: string;
  organization: Organization | null;
  roles: readonly Role[];
}

export async function signSessionToken(
  identity: DemoIdentity,
): Promise<string> {
  const jwt = new SignJWT({
    name: identity.name,
    email: identity.email,
    email_verified: true,
    ...(identity.picture ? { picture: identity.picture } : {}),
    ...(identity.organization ? { org_id: identity.organization.id } : {}),
    [ROLES_CLAIM]: identity.roles,
    sid: crypto.randomUUID(),
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(identity.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setNotBefore("0s")
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`);

  return jwt.sign(secretKey());
}

export interface VerifiedClaims {
  sub: string;
  name: string;
  email: string;
  email_verified: boolean;
  picture?: string;
  org_id?: string;
  roles: readonly Role[];
  exp: number;
  iat: number;
}

export async function verifySessionToken(
  token: string,
): Promise<VerifiedClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.exp !== "number" ||
      typeof payload.iat !== "number"
    ) {
      return null;
    }

    const rawRoles = payload[ROLES_CLAIM];
    const roles = Array.isArray(rawRoles)
      ? (rawRoles.filter((r): r is Role => typeof r === "string") as Role[])
      : [];

    return {
      sub: payload.sub,
      name: payload.name,
      email: payload.email,
      email_verified: payload.email_verified === true,
      ...(typeof payload.picture === "string"
        ? { picture: payload.picture }
        : {}),
      ...(typeof payload.org_id === "string" ? { org_id: payload.org_id } : {}),
      roles,
      exp: payload.exp,
      iat: payload.iat,
    };
  } catch {
    // Expired, tampered with, or wrong issuer/audience — all mean "no session".
    return null;
  }
}
