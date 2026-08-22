import { withPermission } from "@/lib/api/respond";

export const GET = withPermission("org:read", (session) => ({
  organization: session.organization,
  scopedTo: session.user.org_id ?? null,
}));

export const PATCH = withPermission("org:write", (session) => ({
  updated: true,
  organization: session.organization,
}));
