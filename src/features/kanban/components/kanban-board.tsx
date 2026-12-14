"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/utils/cn";
import { TaskCard } from "@/features/kanban/components/task-card";
import { kanbanColumns, type TaskStatus } from "@/features/tasks/types";
import type { BoardTask } from "@/features/projects/types";

function columnTasks(tasks: BoardTask[], status: TaskStatus): BoardTask[] {
  if (status === "in_progress") {
    return tasks.filter(
      (task) => task.status === "in_progress" || task.status === "blocked",
    );
  }
  return tasks.filter((task) => task.status === status);
}

export function KanbanBoard({
  tasks,
  onOpenTask,
  onNewTask,
  onMoveTask,
  onOpenBoard,
  readOnly = false,
}: {
  tasks: BoardTask[];
  onOpenTask: (taskId: string) => void;
  onNewTask: () => void;
  onMoveTask: (taskId: string, status: TaskStatus) => void;
  onOpenBoard?: () => void;
  readOnly?: boolean;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);

  return (
    <div className="flex h-full min-h-0 flex-col border border-line bg-ink-900/70">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-pixel text-[8px] tracking-[0.08em] text-fog">
            KANBAN
          </span>
          <span className="border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[8px] text-muted">
            {tasks.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {onOpenBoard && (
            <button
              type="button"
              onClick={onOpenBoard}
              className="hidden border border-line bg-surface-2 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted transition hover:text-fog xl:block"
            >
              expand
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              onClick={onNewTask}
              className="flex items-center gap-1 border border-lime bg-lime px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-ink-950 transition hover:bg-lime-bright"
            >
              <Plus className="size-3" /> task
            </button>
          )}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-4 gap-1.5 overflow-x-auto p-1.5">
        {kanbanColumns.map((column) => {
          const items = columnTasks(tasks, column.status);
          const active = overColumn === column.status;
          return (
            <section
              key={column.status}
              onDragOver={(event) => {
                if (readOnly) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setOverColumn(column.status);
              }}
              onDragLeave={(event) => {
                if (event.currentTarget.contains(event.relatedTarget as Node)) {
                  return;
                }
                setOverColumn((value) =>
                  value === column.status ? null : value,
                );
              }}
              onDrop={(event) => {
                if (readOnly) return;
                event.preventDefault();
                const taskId =
                  event.dataTransfer.getData("text/plain") || draggingId;
                setOverColumn(null);
                setDraggingId(null);
                if (taskId) onMoveTask(taskId, column.status);
              }}
              className={cn(
                "flex min-w-[132px] flex-col border border-line/80 bg-ink-950/40 transition",
                active && "border-lime/50 bg-lime/[0.04]",
              )}
            >
              <header className="flex items-center justify-between border-b border-line/80 px-2 py-1.5">
                <span className="flex items-center gap-1.5">
                  <span className={cn("size-1.5", column.status === "in_progress" ? "bg-cyan" : column.status === "review" ? "bg-amber" : column.status === "done" ? "bg-lime" : "bg-muted")} />
                  <span className="font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-muted">
                    {column.label}
                  </span>
                </span>
                <span className="font-mono text-[8px] text-dim">
                  {items.length}
                </span>
              </header>

              <div className="flex min-h-[112px] flex-1 flex-col gap-1.5 overflow-y-auto p-1.5">
                {items.length === 0 ? (
                  <div
                    className={cn(
                      "flex flex-1 items-center justify-center border border-dashed border-line/70 p-2 text-center font-mono text-[7px] uppercase leading-4 tracking-[0.1em] text-dim",
                      active && "border-lime/40 text-lime/70",
                    )}
                  >
                    {active ? "drop here" : "empty"}
                  </div>
                ) : (
                  items.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onOpen={onOpenTask}
                      onDragStart={setDraggingId}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setOverColumn(null);
                      }}
                      dragging={draggingId === task.id}
                      compact
                    />
                  ))
                )}
              </div>

              {column.status === "backlog" && !readOnly && (
                <button
                  type="button"
                  onClick={onNewTask}
                  className="flex items-center justify-center gap-1 border-t border-line/80 py-1.5 font-mono text-[7px] uppercase tracking-[0.12em] text-dim transition hover:bg-surface/60 hover:text-lime"
                >
                  <Plus className="size-2.5" /> add task
                </button>
              )}
            </section>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-2.5 py-1.5 font-mono text-[7px] uppercase tracking-[0.1em] text-dim">
        <span>{tasks.filter((task) => task.status === "done").length} done</span>
        <span className="text-line">|</span>
        <span>
          {tasks.filter((task) => task.status === "in_progress").length} active
        </span>
        <span className="ml-auto text-dim/80">drag cards to move</span>
      </div>
    </div>
  );
}
