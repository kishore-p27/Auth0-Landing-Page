"use client";

import { useState } from "react";

import { Badge, Card } from "@/components/ui/primitives";
import {
  PERMISSIONS,
  permissionsForRoles,
  ROLE_PERMISSIONS,
  ROLES,
  type Permission,
  type Role,
} from "@/lib/auth/types";
import { cn } from "@/lib/utils";

/** Routes shown in the outcome table, each gated on one permission. */
const GATED_ROUTES: readonly {
  method: string;
  path: string;
  permission: Permission;
}[] = [
  { method: "GET", path: "/api/org", permission: "org:read" },
  { method: "PATCH", path: "/api/org", permission: "org:write" },
  { method: "GET", path: "/api/members", permission: "members:read" },
  { method: "POST", path: "/api/members/invite", permission: "members:invite" },
  { method: "DELETE", path: "/api/members/:id", permission: "members:remove" },
  { method: "GET", path: "/api/billing", permission: "billing:read" },
  { method: "GET", path: "/api/audit", permission: "audit:read" },
] as const;

/**
 * Lets a visitor hold roles and watch authorization outcomes change.
 *
 * This runs entirely in the browser and grants nothing — it is a model of the
 * policy, not the policy itself. The real decisions are made by the same
 * ROLE_PERMISSIONS table on the server, which is the point worth demonstrating:
 * one source of truth, evaluated where it cannot be tampered with.
 */
export function RbacSandbox() {
  const [roles, setRoles] = useState<Role[]>(["member"]);

  const held = permissionsForRoles(roles);

  function toggleRole(role: Role) {
    setRoles((current) =>
      current.includes(role)
        ? current.filter((r) => r !== role)
        : [...current, role],
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="flex flex-col gap-6">
        <Card className="p-5">
          <h3 className="text-text text-sm font-semibold">Hold some roles</h3>
          <p className="text-muted mt-1 text-sm leading-relaxed">
            Roles are bundles of permissions. A user can hold several at once,
            and the permissions union together.
          </p>

          <div className="mt-4 flex flex-col gap-2">
            {ROLES.map((role) => {
              const active = roles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors",
                    active
                      ? "border-accent bg-accent-soft"
                      : "border-border bg-surface-2 hover:border-border-strong",
                  )}
                >
                  <span className="flex flex-col">
                    <span
                      className={cn(
                        "font-mono text-sm font-medium capitalize",
                        active ? "text-accent" : "text-text",
                      )}
                    >
                      {role}
                    </span>
                    <span className="text-subtle text-xs">
                      {ROLE_PERMISSIONS[role].length}{" "}
                      {ROLE_PERMISSIONS[role].length === 1
                        ? "permission"
                        : "permissions"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "flex h-5 w-9 items-center rounded-full p-0.5 transition-colors",
                      active ? "bg-accent" : "bg-border-strong",
                    )}
                  >
                    <span
                      className={cn(
                        "h-4 w-4 rounded-full bg-white transition-transform",
                        active && "translate-x-4",
                      )}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-text text-sm font-semibold">
            Resulting permissions
          </h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {/*
              Granted state is carried by a glyph as well as colour. Colour
              alone excludes anyone who cannot distinguish these hues, and
              fading the ungranted ones with opacity made them genuinely
              unreadable (2.44:1) rather than merely quiet.
            */}
            {PERMISSIONS.map((permission) => {
              const granted = held.includes(permission);
              return (
                <Badge
                  key={permission}
                  tone={granted ? "accent" : "neutral"}
                  className={cn("font-mono", !granted && "text-subtle")}
                >
                  <span aria-hidden="true">{granted ? "✓" : "·"}</span>
                  <span className="sr-only">
                    {granted ? "granted:" : "not granted:"}
                  </span>
                  {permission}
                </Badge>
              );
            })}
          </div>
          {roles.length === 0 ? (
            <p className="text-warn mt-3 text-xs">
              No roles held — an authenticated user with no authorization. Every
              gated route below now refuses.
            </p>
          ) : null}
        </Card>
      </div>

      {/* ---------- Outcome table ---------- */}
      <Card className="overflow-hidden">
        <div className="border-border bg-surface-2 border-b px-4 py-3">
          <span className="text-text text-sm font-medium">
            What the server would answer
          </span>
        </div>
        <table className="w-full text-left">
          <caption className="sr-only">
            API routes and whether the current roles may call them
          </caption>
          <thead>
            <tr className="text-subtle border-border border-b text-xs uppercase">
              <th scope="col" className="px-4 py-2 font-medium">
                Route
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Requires
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Result
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {GATED_ROUTES.map((route) => {
              const allowed = held.includes(route.permission);
              return (
                <tr key={`${route.method} ${route.path}`}>
                  <td className="px-4 py-2.5 font-mono text-xs">
                    <span className="text-subtle">{route.method}</span>{" "}
                    <span className="text-text">{route.path}</span>
                  </td>
                  <td className="text-muted px-4 py-2.5 font-mono text-xs">
                    {route.permission}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Badge tone={allowed ? "success" : "danger"}>
                      {allowed ? "200 OK" : "403 Forbidden"}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="border-border bg-surface-2 border-t px-4 py-3">
          <p className="text-subtle text-xs leading-relaxed">
            Hiding a button is courtesy, not security. Every one of these routes
            re-checks the permission on the server, because a client can always
            call the endpoint directly.
          </p>
        </div>
      </Card>
    </div>
  );
}
