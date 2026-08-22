import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PATHNAME_HEADER } from "@/proxy";

import { auth } from "./index";
import type { Organization, Permission, Session } from "./types";

/**
 * The path the visitor actually asked for, stamped on by `proxy.ts`.
 *
 * A layout and the page nested inside it both call `requireSession`, and the
 * layout runs first. Reading the real request path here means the deepest link
 * survives the round trip through sign-in, rather than being replaced by
 * whatever the outermost guard happened to hardcode.
 */
async function requestedPath(): Promise<string | undefined> {
  const store = await headers();
  return store.get(PATHNAME_HEADER) ?? undefined;
}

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

/**
 * Returns the session, or redirects to sign-in preserving where the user was
 * headed. `returnTo` is only a fallback — the live request path wins.
 */
export async function requireSession(returnTo?: string): Promise<Session> {
  const session = await auth.getSession();
  if (!session) {
    const destination = (await requestedPath()) ?? returnTo;
    redirect(auth.loginUrl(destination ? { returnTo: destination } : {}));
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
