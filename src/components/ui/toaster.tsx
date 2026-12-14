"use client";

import { useEffect } from "react";
import { Check, Info, TriangleAlert, XCircle } from "lucide-react";
import { cn } from "@/utils/cn";
import { useToastStore, type Toast } from "@/components/ui/toast-store";

const toneStyles: Record<Toast["tone"], string> = {
  info: "border-line bg-surface-2 text-fog",
  success: "border-lime/40 bg-lime/10 text-lime",
  error: "border-coral/40 bg-coral/10 text-coral",
  warn: "border-amber/40 bg-amber/10 text-amber",
};

function ToneIcon({ tone }: { tone: Toast["tone"] }) {
  if (tone === "success") return <Check className="size-4" />;
  if (tone === "error") return <XCircle className="size-4" />;
  if (tone === "warn") return <TriangleAlert className="size-4" />;
  return <Info className="size-4" />;
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((state) => state.dismiss);

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), 3800);
    return () => window.clearTimeout(timer);
  }, [dismiss, toast.id]);

  return (
    <div
      className={cn(
        "pointer-events-auto flex w-[min(92vw,380px)] items-start gap-3 border px-4 py-3 font-mono text-xs shadow-pixel",
        toneStyles[toast.tone],
      )}
      role="status"
    >
      <span className="mt-0.5 shrink-0">
        <ToneIcon tone={toast.tone} />
      </span>
      <p className="flex-1 leading-relaxed">{toast.message}</p>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        className="text-muted transition hover:text-fog"
        aria-label="Dismiss notification"
      >
        <XCircle className="size-3.5" />
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
