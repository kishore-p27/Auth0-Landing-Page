"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { Organization } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

/**
 * Switches the session's organization.
 *
 * The switch is a server round trip that re-issues the session cookie, not a
 * client-side filter — which is the honest way to model it. Tenant scope lives
 * in the session, so changing tenant means changing the session.
 */
export function TenantSwitcher({
  organizations,
  current,
}: {
  organizations: readonly Organization[];
  current: Organization | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function select(org: Organization) {
    setOpen(false);
    void fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ organization: org.id }),
    }).then(() => {
      // Re-render every server component so all org-scoped data refetches.
      startTransition(() => router.refresh());
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="border-border bg-surface hover:border-border-strong flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors"
      >
        <span className="bg-accent text-accent-fg flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold">
          {current?.initials ?? "—"}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-text truncate text-sm font-medium">
            {current?.name ?? "No organization"}
          </span>
          <span className="text-subtle truncate text-xs capitalize">
            {current?.plan ?? "unscoped"}
          </span>
        </span>
        <ChevronIcon className={cn(open && "rotate-180")} />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label="Switch organization"
          className="border-border bg-surface shadow-float absolute top-full right-0 left-0 z-20 mt-1 overflow-hidden rounded-lg border py-1"
        >
          {organizations.map((org) => {
            const active = org.id === current?.id;
            return (
              <li key={org.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => select(org)}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-2.5 py-2 text-left transition-colors",
                    active ? "bg-accent-soft" : "hover:bg-surface-2",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold",
                      active
                        ? "bg-accent text-accent-fg"
                        : "bg-surface-3 text-muted",
                    )}
                  >
                    {org.initials}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-text truncate text-sm">
                      {org.name}
                    </span>
                    <span className="text-subtle font-mono text-[0.6875rem]">
                      {org.id}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {pending ? (
        <span className="text-subtle mt-1 block text-xs">Switching…</span>
      ) : null}
    </div>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("text-subtle shrink-0 transition-transform", className)}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
