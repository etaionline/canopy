import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

export function Badge({
  className,
  tone = "muted",
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: "muted" | "teal" | "gold" | "danger" | "warn";
}) {
  const tones = {
    muted: "text-muted bg-fg/6",
    teal: "text-teal bg-teal/12",
    gold: "text-gold bg-gold/12",
    danger: "text-danger bg-danger/12",
    warn: "text-warn bg-warn/12",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-medium tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
