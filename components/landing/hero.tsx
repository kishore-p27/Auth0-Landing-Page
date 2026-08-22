import { AnchorButton, ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { auth } from "@/lib/auth";

export async function Hero() {
  const session = await auth.getSession();

  return (
    <section className="relative overflow-hidden">
      <div
        className="grid-backdrop pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-6 sm:pt-28 sm:pb-24">
        <div className="flex flex-col items-center gap-6 text-center">
          <Badge tone="accent">
            <span className="bg-accent h-1.5 w-1.5 rounded-full" />
            OpenID Connect, running live on this page
          </Badge>

          <h1 className="text-text max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
            Authentication you can actually watch happen
          </h1>

          <p className="text-muted max-w-2xl text-lg leading-relaxed text-pretty">
            Most auth demos show you a login button and a name on a page. This
            one opens the box: step through the Authorization Code flow with
            PKCE, decode the tokens it produces, and watch role-based access
            control allow and deny requests in real time.
          </p>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            {session ? (
              <ButtonLink href="/console" size="lg">
                Open the console
                <ArrowRight />
              </ButtonLink>
            ) : (
              <AnchorButton
                href={auth.loginUrl({ returnTo: "/console" })}
                size="lg"
              >
                Try the live sign-in
                <ArrowRight />
              </AnchorButton>
            )}
            <ButtonLink href="/#flow" size="lg" variant="outline">
              Walk through the flow
            </ButtonLink>
          </div>

          <dl className="border-border mt-10 grid w-full max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-xl border md:grid-cols-4">
            {[
              { label: "Flow", value: "Auth Code + PKCE" },
              { label: "Tokens", value: "Signed JWT" },
              { label: "Storage", value: "httpOnly cookie" },
              { label: "Model", value: "Org-scoped RBAC" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-surface flex flex-col gap-1 px-4 py-4"
              >
                <dt className="text-subtle text-xs tracking-wide uppercase">
                  {stat.label}
                </dt>
                <dd className="text-text text-sm font-medium">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

function ArrowRight() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}
