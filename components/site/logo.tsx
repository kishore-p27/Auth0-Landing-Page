import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="8"
          className="fill-accent"
        />
        <path
          d="M16 8.5c-3.1 0-5.5 2.4-5.5 5.4v1.6H9.6c-.6 0-1.1.5-1.1 1.1v6.3c0 .6.5 1.1 1.1 1.1h12.8c.6 0 1.1-.5 1.1-1.1v-6.3c0-.6-.5-1.1-1.1-1.1h-.9v-1.6c0-3-2.4-5.4-5.5-5.4Zm3.2 7H12.8v-1.6c0-1.8 1.4-3.2 3.2-3.2s3.2 1.4 3.2 3.2v1.6Z"
          className="fill-accent-fg"
        />
      </svg>
      <span className="text-text text-[0.95rem] font-semibold tracking-tight">
        Gatehouse
      </span>
    </span>
  );
}
