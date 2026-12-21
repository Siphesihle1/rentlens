import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Tone = "forest" | "sage" | "amber" | "neutral" | "outline" | "danger" | "info" | "clay";

const TONES: Record<Tone, string> = {
  forest: "bg-forest text-cream",
  sage: "bg-sage text-forest",
  amber: "bg-amber-soft text-amber-ink",
  neutral: "bg-forest/[0.06] text-ink-soft",
  outline: "border border-line-strong bg-surface text-ink-soft",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  clay: "bg-clay-soft text-clay",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
