import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth/mock";
import { safeReturnTo } from "@/lib/auth/return-to";
import { ROLES, type Role } from "@/lib/auth/types";
import {
  DEFAULT_ORG_ID,
  DEFAULT_ROLES,
  DEMO_USER,
  findOrg,
} from "@/lib/demo/data";
import { env } from "@/lib/env";
import { SESSION_TTL_SECONDS, signSessionToken } from "@/lib/jwt/tokens";

/**
 * Demo login.
 *
 * In `auth0` mode this route does not run at all — the SDK's own middleware
 * mounts `/auth/login` and intercepts the request before routing, which is why
 * the paths match deliberately.
 *
 * There are no credentials here by design: this is a showcase, and collecting a
 * password would mean storing one. The real flow is the Auth0 Universal Login
 * redirect, which the landing page simulates step by step.
 */
export async function GET(request: NextRequest) {
  if (env.AUTH_MODE === "auth0") {
    return new NextResponse("Handled by the Auth0 middleware.", {
      status: 404,
    });
  }

  const params = request.nextUrl.searchParams;
  const returnTo = safeReturnTo(params.get("returnTo"));

  const requestedOrg = params.get("organization");
  const organization = findOrg(requestedOrg ?? DEFAULT_ORG_ID);

  const requestedRoles = params
    .getAll("role")
    .filter((role): role is Role =>
      (ROLES as readonly string[]).includes(role),
    );
  const roles = requestedRoles.length > 0 ? requestedRoles : DEFAULT_ROLES;

  const token = await signSessionToken({
    sub: DEMO_USER.sub,
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    organization,
    roles,
  });

  const response = NextResponse.redirect(new URL(returnTo, request.nextUrl));

  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    // Not readable from JavaScript — this is why the app has no token in
    // localStorage and no XSS payload can exfiltrate the session.
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return response;
}
