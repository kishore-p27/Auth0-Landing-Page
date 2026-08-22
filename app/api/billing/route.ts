import { withPermission } from "@/lib/api/respond";

export const GET = withPermission("billing:read", (session) => ({
  plan: session.organization?.plan ?? null,
  invoices: [
    { id: "inv_0294", amount: "$4,120.00", status: "paid" },
    { id: "inv_0293", amount: "$4,120.00", status: "paid" },
  ],
}));
