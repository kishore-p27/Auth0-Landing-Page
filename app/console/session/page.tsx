import type { Metadata } from "next";
import { cookies } from "next/headers";

import { TokenInspector } from "@/components/landing/token-inspector";
import { Badge, Card } from "@/components/ui/primitives";
import { requireSession } from "@/lib/auth/guards";
import { SESSION_COOKIE } from "@/lib/auth/mock";

export const metadata: Metadata = { title: "Session" };

export default async function SessionPage() {
  const session = await requireSession("/console/session");

  // The cookie is httpOnly, so the browser cannot read it. The server can, and
  // hands it down as a prop — which is exactly how a page shows you your own
  // token without ever making it readable to script on the page.
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value ?? "";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-text text-2xl font-semibold tracking-tight">
          Your session
        </h1>
        <p className="text-muted text-sm">
          This is your actual session token, read from the httpOnly cookie by
          the server and passed down as a prop.{" "}
          <code className="font-mono text-xs">document.cookie</code> in your
          console will show nothing.
        </p>
      </header>

      <Card className="p-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-subtle text-xs tracking-wide uppercase">
              Subject
            </dt>
            <dd className="text-text mt-1 font-mono text-sm">
              {session.user.sub}
            </dd>
          </div>
          <div>
            <dt className="text-subtle text-xs tracking-wide uppercase">
              Organization
            </dt>
            <dd className="text-text mt-1 font-mono text-sm">
              {session.user.org_id ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-subtle text-xs tracking-wide uppercase">
              Roles
            </dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              {session.roles.length > 0 ? (
                session.roles.map((role) => (
                  <Badge key={role} tone="accent" className="font-mono">
                    {role}
                  </Badge>
                ))
              ) : (
                <span className="text-subtle text-sm">none</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-subtle text-xs tracking-wide uppercase">
              Permissions
            </dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              {session.permissions.length > 0 ? (
                session.permissions.map((permission) => (
                  <Badge key={permission} className="font-mono">
                    {permission}
                  </Badge>
                ))
              ) : (
                <span className="text-subtle text-sm">none</span>
              )}
            </dd>
          </div>
        </dl>
      </Card>

      {token ? <TokenInspector initialToken={token} /> : null}
    </div>
  );
}
