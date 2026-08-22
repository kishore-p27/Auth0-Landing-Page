"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Badge } from "@/components/ui/primitives";
import { ROLES, type Role } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

/**
 * Demo-only: re-issues the session with a different role set so a visitor can
 * feel authorization change without needing four separate logins.
 *
 * The endpoint behind this refuses outside mock mode. With a real tenant, roles
 * arrive in the token from Auth0 and no client can alter them.
 */
export function RoleSwitcher({ roles }: { roles: readonly Role[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function apply(next: Role[]) {
    void fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ roles: next }),
    }).then(() => startTransition(() => router.refresh()));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-subtle text-xs font-medium tracking-wide uppercase">
          Your roles
        </span>
        <Badge tone="warn">demo control</Badge>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ROLES.map((role) => {
          const held = roles.includes(role);
          return (
            <button
              key={role}
              type="button"
              disabled={pending}
              aria-pressed={held}
              onClick={() =>
                apply(
                  held
                    ? roles.filter((r) => r !== role)
                    : [...roles, role],
                )
              }
              className={cn(
                "rounded-md border px-2 py-1 font-mono text-xs capitalize transition-colors disabled:opacity-50",
                held
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-2 text-subtle hover:text-text",
              )}
            >
              {role}
            </button>
          );
        })}
      </div>

      <p className="text-subtle text-xs leading-relaxed">
        Changing these re-signs your session token on the server. Watch the
        pages and API results below change with it.
      </p>
    </div>
  );
}
