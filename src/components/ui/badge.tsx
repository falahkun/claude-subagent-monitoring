import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type Tone = "neutral" | "lime" | "amber" | "coral" | "cyan" | "violet";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-surface-2 text-muted",
  lime: "border-lime/30 bg-lime/10 text-lime",
  amber: "border-amber/30 bg-amber/10 text-amber",
  coral: "border-coral/30 bg-coral/10 text-coral",
  cyan: "border-cyan/30 bg-cyan/10 text-cyan",
  violet: "border-violet/30 bg-violet/10 text-violet",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
