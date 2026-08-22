import { Logo } from "@/components/site/logo";

export function SiteFooter() {
  return (
    <footer className="border-border mt-24 border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="text-subtle max-w-md text-sm leading-relaxed">
            A portfolio demonstration of OpenID Connect and role-based access
            control, built with Next.js and TypeScript. Gatehouse is a fictional
            product; no real accounts or data are involved.
          </p>
        </div>
        <div className="text-subtle flex flex-col gap-1 text-sm md:text-right">
          <span>Built by Kishore Pappala</span>
          <a
            href="https://github.com/kishore-p27/Auth0-Landing-Page"
            className="hover:text-text rounded transition-colors"
          >
            Source on GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
