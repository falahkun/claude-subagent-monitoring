import { cn } from "@/utils/cn";

export function PixelMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden
      className={cn("size-7", className)}
    >
      <path d="M4 4h5v3H4zM15 4h5v3h-5z" fill="currentColor" />
      <path
        d="M4 7h16v3h2v6h-2v4h-4v2H8v-2H4v-4H2V10h2z"
        fill="currentColor"
      />
      <path d="M8 11h3v3H8zM14 11h3v3h-3z" fill="var(--color-ink-950)" />
      <path d="M11 16h2v2h-2z" fill="var(--color-ink-950)" />
    </svg>
  );
}

export function Logo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2.5 text-fog", className)}>
      <span className="flex size-9 items-center justify-center border border-lime/40 bg-lime/10 text-lime">
        <PixelMark className="size-6" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-pixel text-[10px] tracking-[0.08em] text-fog">
            AGENT
          </span>
          <span className="mt-1 block font-pixel text-[10px] tracking-[0.08em] text-lime">
            STATION
          </span>
        </span>
      )}
    </span>
  );
}
