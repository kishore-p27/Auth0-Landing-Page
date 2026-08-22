import type { Metadata } from "next";

import { ApiProbe } from "@/components/console/api-probe";
import { PermissionGate } from "@/components/console/permission-gate";
import { Badge, Card } from "@/components/ui/primitives";
import { requireSession } from "@/lib/auth/guards";
import { auditForOrg, usageForOrg } from "@/lib/demo/data";

export const metadata: Metadata = { title: "Overview" };

export default async function ConsoleOverview() {
  const session = await requireSession("/console");
  const org = session.organization;

  const usage = org ? usageForOrg(org.id) : null;
  const audit = org ? auditForOrg(org.id) : [];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-text text-2xl font-semibold tracking-tight">
          {org?.name ?? "No organization"}
        </h1>
        <p className="text-muted text-sm">
          Everything below is scoped to{" "}
          <code className="font-mono text-xs">{org?.id ?? "—"}</code>. Switch
          tenants in the sidebar and every number changes.
        </p>
      </header>

      {usage ? (
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "Active users",
              value: usage.activeUsers.toLocaleString(),
            },
            {
              label: "Logins today",
              value: usage.loginsToday.toLocaleString(),
            },
            { label: "MFA adoption", value: `${usage.mfaAdoption}%` },
            { label: "Failed logins", value: usage.failedLogins.toString() },
          ].map((stat) => (
            <Card key={stat.label} className="p-4">
              <dt className="text-subtle text-xs tracking-wide uppercase">
                {stat.label}
              </dt>
              <dd className="text-text mt-1.5 text-2xl font-semibold tabular-nums">
                {stat.value}
              </dd>
            </Card>
          ))}
        </dl>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-text text-sm font-semibold">Audit log</h2>
        <PermissionGate
          session={session}
          permission="audit:read"
          title="Audit log is restricted"
        >
          <Card className="overflow-hidden">
            <table className="w-full text-left">
              <caption className="sr-only">
                Recent audit events for this organization
              </caption>
              <thead>
                <tr className="text-subtle border-border border-b text-xs uppercase">
                  <th scope="col" className="px-4 py-2 font-medium">
                    Time
                  </th>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Actor
                  </th>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Action
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Outcome
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {audit.map((event) => (
                  <tr key={event.id}>
                    <td className="text-subtle px-4 py-2.5 font-mono text-xs">
                      {event.at}
                    </td>
                    <td className="text-muted px-4 py-2.5 text-xs">
                      {event.actor}
                    </td>
                    <td className="text-text px-4 py-2.5 font-mono text-xs">
                      {event.action}
                      <span className="text-subtle"> → {event.target}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Badge
                        tone={
                          event.outcome === "success" ? "success" : "danger"
                        }
                      >
                        {event.outcome}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </PermissionGate>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-text text-sm font-semibold">Live API probe</h2>
        <ApiProbe />
      </section>
    </div>
  );
}
