"use client";

import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import {
  decodeJwt,
  describeClaim,
  TIMESTAMP_CLAIMS,
} from "@/lib/jwt/decode";
import { cn, formatDuration, formatTimestamp } from "@/lib/utils";

type Tab = "decoded" | "raw";

/**
 * Decodes and explains a JWT.
 *
 * The token handed in is a real one, signed by this application. The inspector
 * deliberately performs no signature verification — decoding and verifying are
 * different operations, and conflating them is a common and dangerous mistake,
 * so the UI says so plainly rather than implying the token has been validated.
 */
export function TokenInspector({ initialToken }: { initialToken: string }) {
  const [token, setToken] = useState(initialToken);
  const [tab, setTab] = useState<Tab>("decoded");
  const [now, setNow] = useState(() => Date.now());

  const decoded = useMemo(() => decodeJwt(token), [token]);

  const exp = decoded?.payload.exp;
  const hasExpiry = typeof exp === "number";

  useEffect(() => {
    if (!hasExpiry) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasExpiry]);

  const remaining = hasExpiry ? (exp as number) * 1000 - now : 0;
  const expired = hasExpiry && remaining <= 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* ---------- The token itself ---------- */}
      <Card className="flex flex-col overflow-hidden">
        <div className="border-border bg-surface-2 flex items-center justify-between gap-2 border-b px-4 py-3">
          <span className="text-text text-sm font-medium">The raw token</span>
          {hasExpiry ? (
            <Badge tone={expired ? "danger" : "success"}>
              {expired ? "expired" : `expires in ${formatDuration(remaining)}`}
            </Badge>
          ) : null}
        </div>

        <div className="p-4">
          <label htmlFor="token-input" className="sr-only">
            JWT to inspect
          </label>
          <textarea
            id="token-input"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            spellCheck={false}
            rows={7}
            className="bg-surface-2 border-border text-muted focus:border-accent w-full resize-y rounded-lg border p-3 font-mono text-xs leading-relaxed break-all outline-none"
          />

          <p className="text-subtle mt-2 text-xs">
            Paste any JWT here to decode it. Nothing is sent anywhere — the
            decoding happens in your browser.
          </p>

          {decoded ? (
            <div className="mt-4">
              <p className="text-subtle mb-2 text-xs font-medium tracking-wide uppercase">
                Three base64url segments
              </p>
              <p className="font-mono text-xs leading-relaxed break-all">
                <span className="text-accent">{decoded.raw.header}</span>
                <span className="text-subtle">.</span>
                <span className="text-success">{decoded.raw.payload}</span>
                <span className="text-subtle">.</span>
                <span className="text-warn">{decoded.raw.signature}</span>
              </p>
              <div className="text-subtle mt-2 flex flex-wrap gap-3 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="bg-accent h-2 w-2 rounded-full" />
                  header
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="bg-success h-2 w-2 rounded-full" />
                  payload
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="bg-warn h-2 w-2 rounded-full" />
                  signature
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-border mt-auto border-t px-4 py-3">
          <p className="text-muted flex gap-2 text-xs leading-relaxed">
            <WarnIcon />
            <span>
              Decoding is not verifying. Anyone can read a JWT — the payload is
              only base64, not encryption. Only a signature check against the
              issuer&apos;s key proves it is genuine, and that must happen on
              the server.
            </span>
          </p>
        </div>
      </Card>

      {/* ---------- Decoded view ---------- */}
      <Card className="flex flex-col overflow-hidden">
        <div
          role="tablist"
          aria-label="Token view"
          className="border-border bg-surface-2 flex gap-1 border-b px-2 py-2"
        >
          {(["decoded", "raw"] as const).map((value) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                tab === value
                  ? "bg-surface text-text shadow-card"
                  : "text-muted hover:text-text",
              )}
            >
              {value === "decoded" ? "Claims" : "JSON"}
            </button>
          ))}
        </div>

        {!decoded ? (
          <div className="text-muted flex flex-1 items-center justify-center p-8 text-center text-sm">
            That does not parse as a JWT. A JWT has exactly three
            dot-separated segments.
          </div>
        ) : tab === "raw" ? (
          <pre className="text-muted flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed">
            <code>
              {JSON.stringify(
                { header: decoded.header, payload: decoded.payload },
                null,
                2,
              )}
            </code>
          </pre>
        ) : (
          <div className="flex-1 overflow-auto">
            <dl className="divide-border divide-y">
              {/*
                dt and dd must be direct children of the div wrapping them —
                an extra nesting level breaks the term/definition association
                that screen readers rely on. A term may have several
                definitions, so the explanation is a second dd rather than a p.
              */}
              {Object.entries(decoded.payload).map(([claim, value]) => (
                <div
                  key={claim}
                  className="flex flex-wrap items-baseline gap-x-2 px-4 py-3"
                >
                  <dt className="text-accent font-mono text-xs font-semibold">
                    {claim}
                  </dt>
                  <dd className="text-text font-mono text-xs break-all">
                    {formatClaimValue(claim, value)}
                  </dd>
                  <dd className="text-subtle mt-1 w-full text-xs leading-relaxed">
                    {describeClaim(claim)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="border-border mt-auto flex items-center gap-2 border-t px-4 py-3">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setToken(initialToken)}
            disabled={token === initialToken}
          >
            Reset token
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              void navigator.clipboard.writeText(token);
            }}
          >
            Copy
          </Button>
        </div>
      </Card>
    </div>
  );
}

function formatClaimValue(claim: string, value: unknown): string {
  if (TIMESTAMP_CLAIMS.has(claim) && typeof value === "number") {
    return `${value} — ${formatTimestamp(value)}`;
  }
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}

function WarnIcon() {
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
      className="text-warn mt-0.5 shrink-0"
    >
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  );
}
