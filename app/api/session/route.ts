import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/auth/mock";
import { ROLES } from "@/lib/auth/types";
import { DEMO_USER, findOrg } from "@/lib/demo/data";
import { env } from "@/lib/env";
import { SESSION_TTL_SECONDS, signSessionToken } from "@/lib/jwt/tokens";

const bodySchema = z.object({
  organization: z.string().optional(),
  roles: z.array(z.enum(ROLES)).optional(),
});

/**
 * Re-issues the session cookie with a different organization or role set.
 *
 * Letting the client choose its own roles would be an obvious privilege
 * escalation in a real system. It is permitted here only because this is a
 * demo whose entire purpose is to let a visitor feel the effect of a role
 * change — and it is hard-disabled outside mock mode, so it cannot survive
 * into a real deployment.
 */
export async function POST(request: NextRequest) {
  if (env.AUTH_MODE !== "mock") {
    return NextResponse.json(
      {
        error: "disabled",
        reason:
          "Session mutation is only available in demo mode. With a real tenant, roles come from Auth0.",
      },
      { status: 403 },
    );
  }

  const existing = await auth.getSession();
  if (!existing) {
    return NextResponse.json(
      { error: "unauthenticated", reason: "Sign in first." },
      { status: 401 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "bad_request", reason: z.prettifyError(parsed.error) },
      { status: 400 },
    );
  }

  const organization = parsed.data.organization
    ? findOrg(parsed.data.organization)
    : existing.organization;

  const roles = parsed.data.roles ?? existing.roles;

  const token = await signSessionToken({
    sub: DEMO_USER.sub,
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    organization,
    roles,
  });

  const response = NextResponse.json({
    organization,
    roles,
  });

  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return response;
}
