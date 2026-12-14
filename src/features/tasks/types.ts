export type TaskStatus =
  | "backlog"
  | "in_progress"
  | "blocked"
  | "review"
  | "done";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export const taskStatusMeta: Record<
  TaskStatus,
  { label: string; short: string; tone: string; dot: string }
> = {
  backlog: {
    label: "Backlog",
    short: "todo",
    tone: "text-muted",
    dot: "bg-muted",
  },
  in_progress: {
    label: "In progress",
    short: "doing",
    tone: "text-cyan",
    dot: "bg-cyan",
  },
  blocked: {
    label: "Blocked",
    short: "blocked",
    tone: "text-coral",
    dot: "bg-coral",
  },
  review: {
    label: "In review",
    short: "review",
    tone: "text-amber",
    dot: "bg-amber",
  },
  done: {
    label: "Done",
    short: "done",
    tone: "text-lime",
    dot: "bg-lime",
  },
};

export const taskPriorityMeta: Record<
  TaskPriority,
  { label: string; tone: "neutral" | "lime" | "amber" | "coral"; ring: string }
> = {
  low: { label: "low", tone: "neutral", ring: "bg-line" },
  medium: { label: "med", tone: "lime", ring: "bg-lime" },
  high: { label: "high", tone: "amber", ring: "bg-amber" },
  urgent: { label: "urgent", tone: "coral", ring: "bg-coral" },
};

export const kanbanColumns: Array<{
  status: TaskStatus;
  label: string;
  accepts: TaskStatus[];
}> = [
  { status: "backlog", label: "Backlog", accepts: ["backlog"] },
  {
    status: "in_progress",
    label: "In progress",
    accepts: ["in_progress", "blocked"],
  },
  { status: "review", label: "Review", accepts: ["review"] },
  { status: "done", label: "Done", accepts: ["done"] },
];
