import Link from "next/link";

import { RoleSwitcher } from "@/components/console/role-switcher";
import { TenantSwitcher } from "@/components/console/tenant-switcher";
import { Logo } from "@/components/site/logo";
import { AnchorButton } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/auth/guards";
import { DEMO_ORGS } from "@/lib/demo/data";

const NAV = [
  { href: "/console", label: "Overview" },
  { href: "/console/members", label: "Members" },
  { href: "/console/session", label: "Session" },
] as const;

/**
 * The protected shell. `requireSession` runs before any child renders, so an
 * unauthenticated visitor is redirected before a single byte of console markup
 * is produced — the gate is server-side, not a flash of content followed by a
 * client-side bounce.
 */
export default async function ConsoleLayout({
  children,
}: LayoutProps<"/console">) {
  const session = await requireSession("/console");

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-border bg-bg/85 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Gatehouse home" className="rounded-md">
            <Logo />
          </Link>

          <nav
            aria-label="Console"
            className="hidden items-center gap-1 sm:flex"
          >
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-muted hover:text-text hover:bg-surface-2 rounded-lg px-3 py-2 text-sm transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <span className="text-muted hidden text-sm md:inline">
              {session.user.email}
            </span>
            <AnchorButton
              href={auth.logoutUrl({ returnTo: "/" })}
              size="sm"
              variant="secondary"
            >
              Sign out
            </AnchorButton>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-6 lg:w-64">
          <TenantSwitcher
            organizations={DEMO_ORGS}
            current={session.organization}
          />
          <RoleSwitcher roles={session.roles} />
        </aside>

        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
