"use client";

import { GripVertical, ListChecks, Sparkles, UserRound } from "lucide-react";
import { cn } from "@/utils/cn";
import { relativeTime } from "@/utils/format";
import { skinSwatch } from "@/features/agents/utils/cat-skins";
import { taskPriorityMeta, taskStatusMeta } from "@/features/tasks/types";
import type { BoardTask } from "@/features/projects/types";

export function TaskCard({
  task,
  onOpen,
  onDragStart,
  onDragEnd,
  dragging,
  compact = false,
}: {
  task: BoardTask;
  onOpen: (taskId: string) => void;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  dragging: boolean;
  compact?: boolean;
}) {
  const priority = taskPriorityMeta[task.priority];
  const status = taskStatusMeta[task.status];
  const doneSteps = task.steps.filter(
    (step) => step.status === "done" || step.status === "skipped",
  ).length;

  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "group relative cursor-grab border border-line bg-surface/90 transition hover:border-line-bright hover:bg-surface-2 active:cursor-grabbing",
        dragging && "opacity-40",
        compact ? "p-2" : "p-2.5",
      )}
    >
      <span
        className={cn("absolute inset-y-0 left-0 w-[3px]", priority.ring)}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-1 pl-1.5">
        <button
          type="button"
          onClick={() => onOpen(task.id)}
          className="min-w-0 flex-1 text-left"
        >
          <h3 className="line-clamp-2 text-[11px] font-bold leading-4 tracking-[-0.01em] text-fog group-hover:text-lime">
            {task.title}
          </h3>
        </button>
        <GripVertical className="mt-0.5 size-3 shrink-0 text-dim opacity-0 transition group-hover:opacity-70" />
      </div>

      {task.description && !compact && (
        <p className="mt-1 line-clamp-2 pl-1.5 font-mono text-[8px] leading-3.5 text-muted">
          {task.description}
        </p>
      )}

      <div className="mt-2 flex items-center gap-1.5 pl-1.5">
        <span className="flex items-center gap-1 border border-line bg-ink-950/60 px-1 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-dim">
          <span className={cn("size-1", priority.ring)} />
          {priority.label}
        </span>
        {task.status === "blocked" && (
          <span className="border border-coral/40 bg-coral/10 px-1 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-coral">
            blocked
          </span>
        )}
        {task.steps.length > 0 && (
          <span className="flex items-center gap-0.5 font-mono text-[7px] text-dim">
            <ListChecks className="size-2.5" />
            {doneSteps}/{task.steps.length}
          </span>
        )}
        <span className="ml-auto flex items-center gap-0.5 font-mono text-[7px] text-dim">
          {task.source === "agent" ? (
            <Sparkles className="size-2.5 text-cyan" />
          ) : (
            <UserRound className="size-2.5" />
          )}
          {task.source}
        </span>
      </div>

      {task.progress > 0 && (
        <div className="mt-1.5 ml-1.5 h-1 w-[calc(100%-6px)] border border-line bg-ink-950">
          <div
            className={cn(
              "h-full",
              task.status === "done" ? "bg-lime" : "bg-cyan/80",
            )}
            style={{ width: `${Math.min(task.progress, 100)}%` }}
          />
        </div>
      )}

      <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-1.5 pl-1.5">
        {task.agent ? (
          <span className="flex min-w-0 items-center gap-1">
            <span
              className="size-2 shrink-0 border border-black/30"
              style={{ background: skinSwatch(task.agent.skin) }}
            />
            <span className="truncate font-mono text-[7px] text-muted">
              {task.agent.name}
            </span>
          </span>
        ) : (
          <span className="font-mono text-[7px] uppercase tracking-[0.1em] text-dim">
            unassigned
          </span>
        )}
        <span className="font-mono text-[7px] text-dim" suppressHydrationWarning>
          {relativeTime(task.updatedAt)}
        </span>
      </div>

      {task.steps.length > 0 && task.status === "in_progress" && (
        <div className="mt-1 space-y-0.5 pl-1.5">
          {task.steps.slice(0, 3).map((step) => (
            <div
              key={step.id}
              className="flex items-center gap-1 font-mono text-[7px] text-dim"
            >
              <span
                className={cn(
                  "size-1 shrink-0",
                  step.status === "done"
                    ? "bg-lime"
                    : step.status === "in_progress"
                      ? "animate-blink bg-cyan"
                      : "bg-line",
                )}
              />
              <span className="truncate">{step.title}</span>
            </div>
          ))}
        </div>
      )}

      <span
        className={cn(
          "absolute -right-px -top-px size-2 border border-ink-950 bg-surface-2",
          task.status === "done" && "bg-lime",
        )}
        style={
          task.status === "done" ? undefined : { background: skinSwatch(task.agent?.skin ?? "mocha") }
        }
        aria-hidden
      />
      <span className="sr-only">{status.label}</span>
    </article>
  );
}
