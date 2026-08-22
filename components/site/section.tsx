import type { ReactNode } from "react";

import { SectionHeading } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function Section({
  id,
  eyebrow,
  title,
  description,
  align = "center",
  className,
  children,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      // Offset for the sticky header so anchor links do not hide the heading.
      className={cn("scroll-mt-20 py-16 sm:py-20", className)}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div
          className={cn("mb-10", align === "center" && "flex justify-center")}
        >
          <SectionHeading
            {...(eyebrow ? { eyebrow } : {})}
            title={title}
            {...(description ? { description } : {})}
            align={align}
          />
        </div>
        {children}
      </div>
    </section>
  );
}
