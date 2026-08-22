import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn(
        "bg-surface border-border shadow-card rounded-xl border",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type BadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "danger"
  | "warn";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-muted border-border",
  accent: "bg-accent-soft text-accent border-transparent",
  success: "bg-success-soft text-success border-transparent",
  danger: "bg-danger-soft text-danger border-transparent",
  warn: "bg-warn-soft text-warn border-transparent",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium",
        BADGE_TONES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

/** Small uppercase label used above section headings. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="text-accent text-xs font-semibold tracking-[0.14em] uppercase">
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" ? "items-center text-center" : "items-start",
      )}
    >
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h2 className="text-text max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="text-muted max-w-2xl text-base leading-relaxed text-pretty">
          {description}
        </p>
      ) : null}
    </div>
  );
}

/** Monospace inline token, used for claim names and URLs. */
export function Mono({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <code
      className={cn(
        "bg-surface-2 border-border rounded border px-1.5 py-0.5 font-mono text-[0.8125rem]",
        className,
      )}
    >
      {children}
    </code>
  );
}
