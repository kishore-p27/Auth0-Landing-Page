import { NextResponse, type NextRequest } from "next/server";

import { assertRuntimeConfig } from "@/lib/env";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` and the exported function
 * from `middleware` to `proxy`. Using the old names on 16 silently does
 * nothing — the file is simply never invoked.
 *
 * Today this exists to stamp the requested path onto the request headers, so
 * that server components can build an accurate `returnTo` instead of guessing.
 * A layout and the page inside it both run `requireSession`, and without this
 * the layout's hardcoded path would win and deep links would lose their
 * destination.
 *
 * When AUTH_MODE flips to `auth0`, this is also where the SDK's middleware is
 * mounted — it is what serves /auth/login, /auth/logout and /auth/callback.
 */
export async function proxy(request: NextRequest) {
  // Request time, never build time — so an unsafe deployment fails on its very
  // first request rather than silently serving forgeable sessions.
  assertRuntimeConfig();

  const headers = new Headers(request.headers);
  headers.set(
    PATHNAME_HEADER,
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );

  return NextResponse.next({ request: { headers } });
}

export const PATHNAME_HEADER = "x-gatehouse-pathname";

export const config = {
  matcher: [
    // Everything except static assets and image optimisation.
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
