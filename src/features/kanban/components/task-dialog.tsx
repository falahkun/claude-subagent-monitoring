"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Circle,
  Clock3,
  ListChecks,
  LoaderCircle,
  Trash2,
  UserRound,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { relativeTime } from "@/utils/format";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { skinSwatch } from "@/features/agents/utils/cat-skins";
import {
  taskPriorityMeta,
  taskStatusMeta,
  type TaskPriority,
  type TaskStatus,
} from "@/features/tasks/types";
import type { BoardAgent, BoardTask } from "@/features/projects/types";

const statuses: TaskStatus[] = [
  "backlog",
  "in_progress",
  "blocked",
  "review",
  "done",
];

const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"];

export function TaskDialog({
  open,
  onOpenChange,
  task,
  agents,
  readOnly,
  onUpdate,
  onDelete,
  onToggleStep,
  updating,
  deleting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: BoardTask | null;
  agents: BoardAgent[];
  readOnly: boolean;
  onUpdate: (patch: {
    status?: TaskStatus;
    priority?: TaskPriority;
    progress?: number;
    agentId?: string | null;
  }) => void;
  onDelete: () => void;
  onToggleStep: (stepId: string, next: "pending" | "done") => void;
  updating: boolean;
  deleting: boolean;
}) {
  const [progress, setProgress] = useState(task?.progress ?? 0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setProgress(task?.progress ?? 0);
    setConfirmDelete(false);
  }, [task?.id, task?.progress]);

  const steps = useMemo(() => task?.steps ?? [], [task?.steps]);
  const doneSteps = steps.filter(
    (step) => step.status === "done" || step.status === "skipped",
  ).length;

  if (!task) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={task.title}
      description={task.description || "No description provided."}
      footer={
        <>
          {!readOnly && (
            <div className="mr-auto">
              {confirmDelete ? (
                <Button
                  variant="danger"
                  size="sm"
                  loading={deleting}
                  onClick={onDelete}
                  icon={<Trash2 className="size-3.5" />}
                >
                  Confirm delete
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(true)}
                  icon={<Trash2 className="size-3.5" />}
                >
                  Delete
                </Button>
              )}
            </div>
          )}
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-dim">
          <span className="flex items-center gap-1 border border-line bg-ink-950/60 px-1.5 py-0.5">
            <Clock3 className="size-2.5" /> created {relativeTime(task.createdAt)}
          </span>
          <span className="flex items-center gap-1 border border-line bg-ink-950/60 px-1.5 py-0.5">
            <UserRound className="size-2.5" /> {task.source}
          </span>
          <span className={cn("border border-line bg-ink-950/60 px-1.5 py-0.5", taskStatusMeta[task.status].tone)}>
            {taskStatusMeta[task.status].label}
          </span>
        </div>

        <section>
          <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
            status
          </p>
          <div className="flex flex-wrap gap-1.5">
            {statuses.map((status) => (
              <button
                key={status}
                type="button"
                disabled={readOnly || updating}
                onClick={() => onUpdate({ status })}
                className={cn(
                  "border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] transition",
                  task.status === status
                    ? "border-lime/60 bg-lime/10 text-lime"
                    : "border-line bg-surface-2 text-muted hover:border-line-bright hover:text-fog",
                  readOnly && "cursor-not-allowed opacity-60",
                )}
              >
                {taskStatusMeta[status].label}
              </button>
            ))}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
              priority
            </p>
            <div className="flex flex-wrap gap-1.5">
              {priorities.map((priority) => (
                <button
                  key={priority}
                  type="button"
                  disabled={readOnly || updating}
                  onClick={() => onUpdate({ priority })}
                  className={cn(
                    "flex items-center gap-1.5 border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] transition",
                    task.priority === priority
                      ? "border-lime/50 bg-lime/10 text-fog"
                      : "border-line bg-surface-2 text-muted hover:text-fog",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5",
                      taskPriorityMeta[priority].ring,
                    )}
                  />
                  {priority}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
              assigned agent
            </p>
            <select
              value={task.agent?.id ?? ""}
              disabled={readOnly || updating}
              onChange={(event) =>
                onUpdate({ agentId: event.target.value || null })
              }
              className="h-9 w-full border border-line bg-ink-950/60 px-2 font-mono text-[10px] text-fog focus:border-lime/60 focus:outline-none disabled:opacity-50"
            >
              <option value="">Unassigned</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name} · desk {agent.deskIndex + 1}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
              progress
            </p>
            <span className="font-mono text-[10px] text-fog">{progress}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={progress}
            disabled={readOnly || updating}
            onChange={(event) => setProgress(Number(event.target.value))}
            className="h-2 w-full cursor-pointer appearance-none border border-line bg-ink-950 accent-lime disabled:opacity-50"
            aria-label="Task progress"
          />
          {progress !== task.progress && !readOnly && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-2"
              loading={updating}
              onClick={() => onUpdate({ progress })}
            >
              Save progress
            </Button>
          )}
          <div className="mt-2 h-1.5 w-full border border-line bg-ink-950">
            <div
              className="h-full bg-lime transition-[width]"
              style={{ width: `${task.progress}%` }}
            />
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
              <ListChecks className="size-3" /> steps
            </p>
            <span className="font-mono text-[9px] text-dim">
              {doneSteps}/{steps.length}
            </span>
          </div>
          {steps.length === 0 ? (
            <p className="border border-dashed border-line bg-ink-950/30 px-3 py-4 text-center font-mono text-[9px] text-dim">
              This task has no steps yet.
            </p>
          ) : (
            <ul className="space-y-1">
              {steps.map((step, index) => {
                const closed =
                  step.status === "done" || step.status === "skipped";
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      disabled={readOnly || updating}
                      onClick={() =>
                        onToggleStep(step.id, closed ? "pending" : "done")
                      }
                      className={cn(
                        "flex w-full items-start gap-2 border border-line bg-ink-950/40 px-2 py-1.5 text-left transition hover:border-line-bright disabled:cursor-not-allowed",
                        closed && "opacity-70",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-3.5 shrink-0 items-center justify-center border",
                          closed
                            ? "border-lime/50 bg-lime/15 text-lime"
                            : "border-line text-transparent",
                        )}
                      >
                        {step.status === "in_progress" ? (
                          <LoaderCircle className="size-2.5 animate-spin text-cyan" />
                        ) : closed ? (
                          <Check className="size-2.5" />
                        ) : (
                          <Circle className="size-2" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block font-mono text-[10px] leading-4",
                            closed ? "text-muted line-through" : "text-fog",
                          )}
                        >
                          {index + 1}. {step.title}
                        </span>
                      </span>
                      <span className="font-mono text-[7px] uppercase tracking-[0.1em] text-dim">
                        {step.status.replace("_", " ")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {task.agent && (
          <section className="flex items-center gap-2 border border-line bg-ink-950/40 px-3 py-2">
            <span
              className="size-3 border border-black/30"
              style={{ background: skinSwatch(task.agent.skin) }}
            />
            <span className="font-mono text-[10px] text-fog">
              {task.agent.name}
            </span>
            <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-dim">
              {task.agent.provider}
            </span>
            <span className="ml-auto font-mono text-[8px] text-dim">
              updated {relativeTime(task.updatedAt)}
            </span>
          </section>
        )}
      </div>
    </Dialog>
  );
}
