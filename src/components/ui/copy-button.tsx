"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/utils/cn";
import { toast } from "@/components/ui/toast-store";

type CopyButtonProps = {
  value: string;
  label?: string;
  className?: string;
  compact?: boolean;
};

export function CopyButton({
  value,
  label = "Copy",
  className,
  compact = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement("textarea");
      area.value = value;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    toast("Copied to clipboard", "success");
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "inline-flex items-center gap-1.5 border border-line bg-surface px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted transition hover:border-lime/40 hover:text-lime",
        compact && "px-2 py-1",
        className,
      )}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
      {!compact && (copied ? "Copied" : label)}
    </button>
  );
}
