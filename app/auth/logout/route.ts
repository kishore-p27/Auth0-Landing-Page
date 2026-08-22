import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth/mock";
import { safeReturnTo } from "@/lib/auth/return-to";
import { env } from "@/lib/env";

/**
 * Demo logout. Clears the session cookie and returns to the landing page.
 *
 * In `auth0` mode the SDK intercepts this path and additionally redirects to
 * the tenant's `/v2/logout` endpoint so the Auth0 session ends too — clearing
 * only the local cookie would leave the user silently re-authenticated on the
 * next login attempt.
 */
export async function GET(request: NextRequest) {
  if (env.AUTH_MODE === "auth0") {
    return new NextResponse("Handled by the Auth0 middleware.", {
      status: 404,
    });
  }

  const returnTo = safeReturnTo(
    request.nextUrl.searchParams.get("returnTo"),
    "/",
  );
  const response = NextResponse.redirect(new URL(returnTo, request.nextUrl));

  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
