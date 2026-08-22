import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Gatehouse — identity for B2B software",
    template: "%s · Gatehouse",
  },
  description:
    "An interactive demonstration of OpenID Connect: watch the Authorization Code flow with PKCE run step by step, inspect the tokens it produces, and see role-based access control decide in real time.",
  metadataBase: new URL("http://localhost:3000"),
  openGraph: {
    title: "Gatehouse — identity for B2B software",
    description:
      "Watch the Authorization Code flow with PKCE run step by step, inspect real tokens, and see RBAC decide in real time.",
    type: "website",
  },
};

/**
 * Applied before first paint so the correct theme is present in the very first
 * frame. Doing this in a `useEffect` instead would render the light theme, then
 * repaint dark — the flash every themed site gets wrong.
 */
const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem("gatehouse-theme");
    if (stored === "light" || stored === "dark") {
      document.documentElement.setAttribute("data-theme", stored);
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          // Runs before paint; the content is a constant defined above, never
          // user input.
        />
      </head>
      <body className="bg-bg text-text flex min-h-full flex-col">
        <a
          href="#main"
          className="bg-accent text-accent-fg focus:ring-accent sr-only rounded-md px-4 py-2 font-medium focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
