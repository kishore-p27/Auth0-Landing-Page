import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/site/logo";
import { AnchorButton } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { safeReturnTo } from "@/lib/auth/return-to";
import { DEMO_ORGS, DEMO_USER } from "@/lib/demo/data";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Stands in for Auth0 Universal Login.
 *
 * With a real tenant this page does not exist — the browser is redirected to
 * the tenant's own hosted page on Auth0's domain, which is the reason this
 * application never handles a password. The page says so explicitly rather
 * than pretending to be a credential form.
 */
export default async function SignInPage({
  searchParams,
}: PageProps<"/auth/signin">) {
  // Next 16: searchParams is a promise and must be awaited.
  const params = await searchParams;

  const rawReturnTo = Array.isArray(params.returnTo)
    ? params.returnTo[0]
    : params.returnTo;
  const returnTo = safeReturnTo(rawReturnTo);

  const rawOrg = Array.isArray(params.organization)
    ? params.organization[0]
    : params.organization;

  const continueParams = new URLSearchParams({ returnTo });
  if (rawOrg) continueParams.set("organization", rawOrg);

  const targetOrg = DEMO_ORGS.find((org) => org.id === rawOrg);

  return (
    <div className="flex min-h-full flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link href="/" className="rounded-md">
            <Logo />
          </Link>
        </div>

        <Card className="overflow-hidden">
          <div className="border-border border-b px-6 py-5 text-center">
            <Badge tone="warn">stand-in for Universal Login</Badge>
            <h1 className="text-text mt-3 text-xl font-semibold tracking-tight">
              Continue to Gatehouse
            </h1>
            <p className="text-muted mt-2 text-sm leading-relaxed">
              With a configured tenant, you would be on Auth0&apos;s own domain
              right now, entering credentials this application never sees.
            </p>
          </div>

          <div className="flex flex-col gap-4 px-6 py-6">
            <div className="bg-surface-2 border-border flex items-center gap-3 rounded-lg border p-3">
              <span className="bg-accent text-accent-fg flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                {DEMO_USER.name.charAt(0)}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-text truncate text-sm font-medium">
                  {DEMO_USER.name}
                </span>
                <span className="text-subtle truncate text-xs">
                  {DEMO_USER.email}
                </span>
              </span>
            </div>

            {targetOrg ? (
              <p className="text-muted text-xs">
                Signing in to{" "}
                <span className="text-text font-medium">{targetOrg.name}</span>.
                Auth0 would validate this against the{" "}
                <code className="font-mono">org_id</code> claim.
              </p>
            ) : null}

            <AnchorButton
              href={`/auth/login?${continueParams.toString()}`}
              size="lg"
              className="w-full"
            >
              Continue
            </AnchorButton>

            <p className="text-subtle text-center text-xs leading-relaxed">
              No password is requested because none is stored. This demo issues
              a signed session token directly.
            </p>
          </div>

          <div className="border-border bg-surface-2 border-t px-6 py-3">
            <p className="text-subtle text-center text-xs">
              Returning to{" "}
              <code className="font-mono">{returnTo}</code> after sign-in
            </p>
          </div>
        </Card>

        <p className="text-subtle mt-6 text-center text-sm">
          <Link href="/" className="hover:text-text rounded transition-colors">
            Back to the landing page
          </Link>
        </p>
      </div>
    </div>
  );
}
