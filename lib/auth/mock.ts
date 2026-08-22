import "server-only";

import { cookies } from "next/headers";

import { findOrg } from "@/lib/demo/data";
import { verifySessionToken } from "@/lib/jwt/tokens";

import type { AuthProvider } from "./provider";
import {
  permissionsForRoles,
  ROLES_CLAIM,
  type LoginOptions,
  type LogoutOptions,
  type Session,
} from "./types";

export const SESSION_COOKIE = "gh_session";

/**
 * The no-tenant provider. Sessions are real signed JWTs in an httpOnly cookie,
 * verified server-side on every read — the same trust model as the real thing,
 * just with a local issuer.
 *
 * Login and logout URLs mirror Auth0's `/auth/login` and `/auth/logout` route
 * shape so that components linking to them do not change when the real provider
 * takes over.
 */
export class MockAuthProvider implements AuthProvider {
  readonly mode = "mock" as const;

  async getSession(): Promise<Session | null> {
    // Next 16 removed synchronous access to request APIs — this must be awaited.
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const claims = await verifySessionToken(token);
    if (!claims) return null;

    const organization = claims.org_id ? findOrg(claims.org_id) : null;

    return {
      user: {
        sub: claims.sub,
        name: claims.name,
        email: claims.email,
        emailVerified: claims.email_verified,
        ...(claims.picture ? { picture: claims.picture } : {}),
        ...(claims.org_id ? { org_id: claims.org_id } : {}),
        [ROLES_CLAIM]: claims.roles,
      },
      organization,
      roles: claims.roles,
      permissions: permissionsForRoles(claims.roles),
      expiresAt: claims.exp * 1000,
    };
  }

  loginUrl(options: LoginOptions = {}): string {
    const params = new URLSearchParams();
    if (options.returnTo) params.set("returnTo", options.returnTo);
    if (options.organization) params.set("organization", options.organization);
    if (options.screenHint) params.set("screen_hint", options.screenHint);
    const query = params.toString();
    return `/auth/login${query ? `?${query}` : ""}`;
  }

  logoutUrl(options: LogoutOptions = {}): string {
    const params = new URLSearchParams();
    if (options.returnTo) params.set("returnTo", options.returnTo);
    const query = params.toString();
    return `/auth/logout${query ? `?${query}` : ""}`;
  }
}
