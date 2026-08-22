import { withPermission } from "@/lib/api/respond";

export const POST = withPermission("members:invite", (session) => ({
  invited: true,
  organization: session.organization?.name ?? null,
  note: "Demo endpoint — no invitation is actually sent.",
}));
