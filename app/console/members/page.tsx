import type { Metadata } from "next";

import { PermissionGate } from "@/components/console/permission-gate";
import { Badge, Card } from "@/components/ui/primitives";
import { requireSession } from "@/lib/auth/guards";
import { membersForOrg } from "@/lib/demo/data";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage() {
  const session = await requireSession("/console/members");
  const org = session.organization;
  const members = org ? membersForOrg(org.id) : [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-text text-2xl font-semibold tracking-tight">
          Members
        </h1>
        <p className="text-muted text-sm">
          Membership belongs to the organization, not to the user. The same
          person can be an owner in one tenant and a viewer in another.
        </p>
      </header>

      <PermissionGate
        session={session}
        permission="members:read"
        title="Member list is restricted"
      >
        <Card className="overflow-hidden">
          <table className="w-full text-left">
            <caption className="sr-only">
              Members of {org?.name ?? "this organization"}
            </caption>
            <thead>
              <tr className="text-subtle border-border border-b text-xs uppercase">
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Name
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Roles
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  Last seen
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {members.map((member) => (
                <tr key={member.id}>
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="text-text text-sm font-medium">
                        {member.name}
                      </span>
                      <span className="text-subtle text-xs">
                        {member.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {member.roles.map((role) => (
                        <Badge key={role} tone="accent" className="font-mono">
                          {role}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        member.status === "active"
                          ? "success"
                          : member.status === "invited"
                            ? "warn"
                            : "danger"
                      }
                    >
                      {member.status}
                    </Badge>
                  </td>
                  <td className="text-subtle px-4 py-3 text-right text-xs">
                    {member.lastSeen}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </PermissionGate>
    </div>
  );
}
