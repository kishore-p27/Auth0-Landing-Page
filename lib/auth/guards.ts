import "server-only";

import { redirect } from "next/navigation";

import { auth } from "./index";
import type { Organization, Permission, Session } from "./types";

/**
 * Server-side authorization. These are the only sanctioned way to gate a
 * server component or route handler.
 *
 * The client-side gates elsewhere in this app are presentational — they hide
 * controls the user cannot use. They are not security. Every actual decision
 * passes through one of these functions, on the server, after the session token
 * has been cryptographically verified.
 */

export class ForbiddenError extends Error {
  constructor(readonly permission: Permission) {
    super(`Missing required permission: ${permission}`);
    this.name = "ForbiddenError";
  }
}

/** Returns the session, or redirects to login preserving where the user was headed. */
export async function requireSession(returnTo?: string): Promise<Session> {
  const session = await auth.getSession();
  if (!session) {
    redirect(auth.loginUrl(returnTo ? { returnTo } : {}));
  }
  return session;
}

/** Returns the session's organization, or redirects to the tenant picker. */
export async function requireOrg(
  returnTo?: string,
): Promise<{ session: Session; organization: Organization }> {
  const session = await requireSession(returnTo);
  if (!session.organization) {
    redirect("/console/select-organization");
  }
  return { session, organization: session.organization };
}

/** Returns the session, or throws ForbiddenError if the permission is missing. */
export async function requirePermission(
  permission: Permission,
  returnTo?: string,
): Promise<Session> {
  const session = await requireSession(returnTo);
  if (!session.permissions.includes(permission)) {
    throw new ForbiddenError(permission);
  }
  return session;
}

/** Non-throwing variant for route handlers that need to return a 401/403 body. */
export async function checkPermission(
  permission: Permission,
): Promise<
  | { ok: true; session: Session }
  | { ok: false; status: 401 | 403; reason: string }
> {
  const session = await auth.getSession();

  if (!session) {
    return {
      ok: false,
      status: 401,
      reason: "No valid session cookie was presented.",
    };
  }

  if (!session.permissions.includes(permission)) {
    return {
      ok: false,
      status: 403,
      reason: `Session lacks the '${permission}' permission. Held roles: ${
        session.roles.join(", ") || "none"
      }.`,
    };
  }

  return { ok: true, session };
}
