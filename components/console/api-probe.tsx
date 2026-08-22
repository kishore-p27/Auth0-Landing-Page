"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface Probe {
  method: "GET" | "POST" | "PATCH";
  path: string;
  requires: string;
}

const PROBES: readonly Probe[] = [
  { method: "GET", path: "/api/org", requires: "org:read" },
  { method: "PATCH", path: "/api/org", requires: "org:write" },
  { method: "GET", path: "/api/members", requires: "members:read" },
  { method: "POST", path: "/api/members/invite", requires: "members:invite" },
  { method: "GET", path: "/api/billing", requires: "billing:read" },
  { method: "GET", path: "/api/audit", requires: "audit:read" },
] as const;

interface Result {
  status: number;
  body: string;
  ms: number;
}

/**
 * Performs one probe. Lives outside the component because timing and network
 * calls are side effects — keeping them at module scope leaves the component
 * body pure, which is what the React Compiler needs in order to memoise it.
 */
async function runProbe(probe: Probe): Promise<Result> {
  const started = performance.now();

  const response = await fetch(probe.path, {
    method: probe.method,
    headers: { "content-type": "application/json" },
    ...(probe.method === "GET" ? {} : { body: "{}" }),
  });

  const text = await response.text();
  let body = text;
  try {
    body = JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    // Leave non-JSON bodies as-is.
  }

  return {
    status: response.status,
    body,
    ms: Math.round(performance.now() - started),
  };
}

/**
 * Calls the protected endpoints for real and shows what comes back.
 *
 * These are genuine network requests to genuine route handlers — the status
 * codes are produced by the server's own permission checks, not simulated in
 * the browser. Change your roles and the same button starts returning 403.
 */
export function ApiProbe() {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function call(probe: Probe) {
    const key = `${probe.method} ${probe.path}`;
    setBusy(key);
    try {
      const result = await runProbe(probe);
      setResults((current) => ({ ...current, [key]: result }));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="border-border bg-surface-2 flex items-center justify-between border-b px-4 py-3">
        <span className="text-text text-sm font-medium">
          Call the protected API
        </span>
        <span className="text-subtle text-xs">real requests, real answers</span>
      </div>

      <ul className="divide-border divide-y">
        {PROBES.map((probe) => {
          const key = `${probe.method} ${probe.path}`;
          const result = results[key];
          const ok = result && result.status >= 200 && result.status < 300;

          return (
            <li key={key} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <code className="font-mono text-xs">
                  <span className="text-subtle">{probe.method}</span>{" "}
                  <span className="text-text">{probe.path}</span>
                </code>
                <span className="text-subtle font-mono text-xs">
                  needs {probe.requires}
                </span>

                <div className="ml-auto flex items-center gap-2">
                  {result ? (
                    <>
                      <span className="text-subtle text-xs">{result.ms}ms</span>
                      <Badge tone={ok ? "success" : "danger"}>
                        {result.status}
                      </Badge>
                    </>
                  ) : null}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void call(probe)}
                    disabled={busy === key}
                  >
                    {busy === key ? "…" : "Send"}
                  </Button>
                </div>
              </div>

              {result ? (
                <pre
                  className={cn(
                    "mt-2 overflow-x-auto rounded-md border p-3 font-mono text-xs leading-relaxed",
                    ok
                      ? "border-border bg-surface-2 text-muted"
                      : "border-danger/30 bg-danger-soft text-danger",
                  )}
                >
                  <code>{result.body}</code>
                </pre>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
