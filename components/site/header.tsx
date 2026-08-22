import Link from "next/link";

import { Logo } from "@/components/site/logo";
import { AnchorButton, ButtonLink } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { auth } from "@/lib/auth";

const NAV = [
  { href: "/#flow", label: "How it works" },
  { href: "/#inspector", label: "Token inspector" },
  { href: "/#rbac", label: "Access control" },
] as const;

/**
 * Server component: the session is read on the server, so the header renders
 * already knowing whether the visitor is signed in. There is no authenticated
 * flicker and no client-side session fetch.
 */
export async function SiteHeader() {
  const session = await auth.getSession();

  return (
    <header className="border-border bg-bg/85 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-md" aria-label="Gatehouse home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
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

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session ? (
            <>
              <ButtonLink href="/console" size="sm" variant="secondary">
                Console
              </ButtonLink>
              <AnchorButton
                href={auth.logoutUrl({ returnTo: "/" })}
                size="sm"
                variant="ghost"
              >
                Sign out
              </AnchorButton>
            </>
          ) : (
            <AnchorButton
              href={auth.loginUrl({ returnTo: "/console" })}
              size="sm"
            >
              Sign in
            </AnchorButton>
          )}
        </div>
      </div>
    </header>
  );
}
