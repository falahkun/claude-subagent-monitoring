"use client";

import { useEffect, useState, type ReactNode } from "react";
import { GripVertical, RotateCcw, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { DEFAULT_BOARD_WIDTH_VW } from "@/features/projects/hooks/use-project-ui-store";

type KanbanDrawerProps = {
  open: boolean;
  onClose: () => void;
  widthVw: number;
  onWidthChange: (vw: number) => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function KanbanDrawer({
  open,
  onClose,
  widthVw,
  onWidthChange,
  title,
  subtitle,
  children,
}: KanbanDrawerProps) {
  const [resizing, setResizing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Do not close the drawer if a modal <dialog> is currently open above it.
      if (document.querySelector("dialog[open]")) return;
      onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!resizing) return;
    const previousCursor = document.body.style.cursor;
    const previousSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onPointerMove = (event: PointerEvent) => {
      if (window.innerWidth <= 0) return;
      const nextVw =
        ((window.innerWidth - event.clientX) / window.innerWidth) * 100;
      onWidthChange(nextVw);
    };

    const onPointerUp = () => {
      setResizing(false);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousSelect;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [resizing, onWidthChange]);

  if (!open) return null;

  const isCustomWidth = Math.abs(widthVw - DEFAULT_BOARD_WIDTH_VW) >= 0.5;

  return (
    <>
      <div
        className="fixed inset-0 z-[55] bg-ink-950/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label={`${title} kanban board`}
        className={cn(
          "fixed inset-y-0 right-0 z-[60] flex w-full flex-col border-l border-line bg-ink-950/95 shadow-[-10px_0_30px_rgba(0,0,0,0.7)] backdrop-blur-md sm:min-w-[340px] sm:max-w-[90vw]",
          !resizing && "transition-[width] duration-75",
        )}
        style={{ ["--drawer-w" as string]: `${widthVw}vw` }}
      >
        <style>{`
          @media (min-width: 640px) {
            aside[aria-label$="kanban board"] {
              width: var(--drawer-w);
            }
          }
        `}</style>

        {/* Left resize handle (desktop / tablet) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize kanban sidebar"
          title="Drag to resize · Double-click to reset (50%)"
          onPointerDown={(event) => {
            event.preventDefault();
            setResizing(true);
          }}
          onDoubleClick={() => onWidthChange(DEFAULT_BOARD_WIDTH_VW)}
          className={cn(
            "group absolute inset-y-0 -left-1.5 z-20 hidden w-3 cursor-col-resize items-center justify-center sm:flex",
          )}
        >
          <div
            className={cn(
              "h-full w-[2px] transition-colors",
              resizing ? "bg-lime" : "bg-transparent group-hover:bg-lime/70",
            )}
          />
          <div
            className={cn(
              "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-line bg-ink-900 px-0.5 py-2 text-dim transition",
              resizing
                ? "border-lime text-lime"
                : "opacity-0 group-hover:opacity-100 group-hover:text-fog",
            )}
          >
            <GripVertical className="size-3" />
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-line bg-ink-950 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-pixel text-[9px] text-fog">
              {title} · BOARD
            </p>
            {subtitle && (
              <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isCustomWidth && (
              <button
                type="button"
                onClick={() => onWidthChange(DEFAULT_BOARD_WIDTH_VW)}
                className="hidden items-center gap-1 border border-line bg-surface-2 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted transition hover:border-lime/40 hover:text-lime sm:inline-flex"
                title="Reset width to 50%"
              >
                <RotateCcw className="size-2.5" />
                {Math.round(widthVw)}% · reset
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="border border-line bg-surface-2 p-2 text-muted transition hover:border-coral/40 hover:text-coral"
              aria-label="Close board"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 p-3">{children}</div>
      </aside>
    </>
  );
}
