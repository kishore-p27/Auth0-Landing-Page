import { withPermission } from "@/lib/api/respond";
import { membersForOrg } from "@/lib/demo/data";

export const GET = withPermission("members:read", (session) => ({
  // Scoped by the session's organization, never by a client-supplied id —
  // otherwise any member of one tenant could read another's roster.
  members: session.organization
    ? membersForOrg(session.organization.id)
    : [],
}));
