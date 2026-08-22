import "server-only";

import { Auth0Client } from "@auth0/nextjs-auth0/server";

import { findOrg } from "@/lib/demo/data";

import type { AuthProvider } from "./provider";
import {
  permissionsForRoles,
  ROLES_CLAIM,
  type LoginOptions,
  type LogoutOptions,
  type Role,
  type Session,
} from "./types";

/**
 * The real provider. Inert until AUTH_MODE=auth0 and a tenant is configured.
 *
 * Written against `@auth0/nextjs-auth0` v4, whose API differs substantially
 * from the v3 `handleAuth()` pattern that most tutorials still show. In v4 the
 * `/auth/login`, `/auth/logout` and `/auth/callback` routes are mounted by the
 * SDK's own middleware (see `proxy.ts`), which is why the URL builders below
 * are plain strings rather than route handlers.
 */
export class Auth0AuthProvider implements AuthProvider {
  readonly mode = "auth0" as const;

  private readonly client = new Auth0Client();

  async getSession(): Promise<Session | null> {
    const session = await this.client.getSession();
    if (!session?.user) return null;

    const user = session.user as Record<string, unknown>;

    const sub = typeof user.sub === "string" ? user.sub : null;
    if (!sub) return null;

    const rawRoles = user[ROLES_CLAIM];
    const roles = Array.isArray(rawRoles)
      ? (rawRoles.filter((r): r is Role => typeof r === "string") as Role[])
      : [];

    const orgId = typeof user.org_id === "string" ? user.org_id : undefined;

    return {
      user: {
        sub,
        name: typeof user.name === "string" ? user.name : "",
        email: typeof user.email === "string" ? user.email : "",
        emailVerified: user.email_verified === true,
        ...(typeof user.picture === "string"
          ? { picture: user.picture }
          : {}),
        ...(orgId ? { org_id: orgId } : {}),
        [ROLES_CLAIM]: roles,
      },
      // Swap for a real organizations lookup once the tenant defines them.
      organization: orgId ? findOrg(orgId) : null,
      roles,
      permissions: permissionsForRoles(roles),
      expiresAt: Date.now(),
    };
  }

  loginUrl(options: LoginOptions = {}): string {
    const params = new URLSearchParams();
    if (options.returnTo) params.set("returnTo", options.returnTo);
    // Auth0 forwards this to /authorize and validates it against `org_id`.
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
