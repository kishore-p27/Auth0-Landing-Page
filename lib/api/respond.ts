import "server-only";

import { NextResponse } from "next/server";

import { checkPermission } from "@/lib/auth/guards";
import type { Permission, Session } from "@/lib/auth/types";

/**
 * Wraps a route handler in a server-side permission check.
 *
 * Every gated endpoint goes through here, so the authorization decision is made
 * in exactly one place. The failure bodies are intentionally descriptive
 * because this is a teaching demo — a production API would not explain which
 * permission was missing, since that leaks the shape of your policy.
 */
export function withPermission(
  permission: Permission,
  handler: (session: Session) => Promise<unknown> | unknown,
) {
  return async function handle(): Promise<NextResponse> {
    const result = await checkPermission(permission);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.status === 401 ? "unauthenticated" : "forbidden",
          required: permission,
          reason: result.reason,
        },
        { status: result.status },
      );
    }

    const body = await handler(result.session);
    return NextResponse.json(body satisfies unknown, { status: 200 });
  };
}
