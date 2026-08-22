import { withPermission } from "@/lib/api/respond";
import { auditForOrg } from "@/lib/demo/data";

export const GET = withPermission("audit:read", (session) => ({
  events: session.organization ? auditForOrg(session.organization.id) : [],
}));
