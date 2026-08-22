import type { ReactNode } from "react";

import { Card } from "@/components/ui/primitives";
import { hasPermission, type Permission, type Session } from "@/lib/auth/types";

/**
 * Renders children only when the session holds `permission`, and explains the
 * refusal otherwise.
 *
 * This is presentation. It keeps the console honest about what the current
 * roles can reach, but it is not the security boundary — the data behind each
 * of these panels is fetched through a server guard that checks the same
 * permission independently.
 */
export function PermissionGate({
  session,
  permission,
  title,
  children,
}: {
  session: Session;
  permission: Permission;
  title: string;
  children: ReactNode;
}) {
  if (hasPermission(session, permission)) return <>{children}</>;

  return (
    <Card className="border-dashed p-6">
      <div className="flex flex-col items-start gap-2">
        <h3 className="text-text text-sm font-semibold">{title}</h3>
        <p className="text-muted text-sm leading-relaxed">
          Your session does not hold{" "}
          <code className="text-danger font-mono text-xs">{permission}</code>.
          Grant yourself a role that includes it using the control in the
          sidebar, and this panel will fill in.
        </p>
        <p className="text-subtle text-xs">
          Currently holding: {session.roles.join(", ") || "no roles"}
        </p>
      </div>
    </Card>
  );
}
