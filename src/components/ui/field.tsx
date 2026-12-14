"use client";

import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full border border-line bg-ink-950/60 px-3 font-mono text-sm text-fog placeholder:text-muted/60 transition focus:border-lime/60 focus:outline-none focus:ring-2 focus:ring-lime/15 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full resize-y border border-line bg-ink-950/60 px-3 py-2.5 font-mono text-sm text-fog placeholder:text-muted/60 transition focus:border-lime/60 focus:outline-none focus:ring-2 focus:ring-lime/15 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      className={cn(
        "mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-muted",
        className,
      )}
      {...props}
    />
  );
}
