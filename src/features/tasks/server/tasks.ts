import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  agents,
  taskSteps,
  tasks,
} from "@/lib/db/schema";
import type { Agent, Task, TaskStep } from "@/lib/db/schema";
import { emitProjectBoardChanged } from "@/features/realtime/server/emitter";
import { logActivity } from "@/features/activity/server/activity-service";
import type {
  AgentTaskCreateInput,
  AgentTaskUpdateInput,
  TaskCreateInput,
  TaskUpdateInput,
} from "@/features/tasks/validation";

export async function createTask(input: {
  projectId: string;
  agentId?: string | null;
  source: "agent" | "user";
  data: TaskCreateInput | AgentTaskCreateInput;
  start?: boolean;
}): Promise<{ task: Task; steps: TaskStep[] }> {
  const shouldStart = Boolean("start" in input.data && input.data.start);
  const status = shouldStart ? "in_progress" : input.data.status;
  const now = new Date();

  const result = await db.transaction(async (tx) => {
    const [{ count }] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(tasks)
      .where(eq(tasks.projectId, input.projectId));

    const [task] = await tx
      .insert(tasks)
      .values({
        projectId: input.projectId,
        agentId: input.agentId ?? null,
        title: input.data.title,
        description: input.data.description ?? "",
        status,
        priority: input.data.priority,
        source: input.source,
        position: Number(count ?? 0),
        startedAt: status === "in_progress" ? now : null,
      })
      .returning();

    const stepValues = (input.data.steps ?? []).map((step, index) => {
      const title = typeof step === "string" ? step : step.title;
      const stepStatus =
        typeof step === "string" ? "pending" : (step.status ?? "pending");
      return {
        taskId: task.id,
        title,
        status: stepStatus,
        position: index,
        completedAt: stepStatus === "done" ? now : null,
      };
    });
    const steps =
      stepValues.length > 0
        ? await tx.insert(taskSteps).values(stepValues).returning()
        : [];

    if (shouldStart && input.agentId) {
      await tx
        .update(agents)
        .set({
          status: "working",
          currentTaskId: task.id,
          lastSeenAt: now,
          updatedAt: now,
        })
        .where(eq(agents.id, input.agentId));
    }

    return { task, steps };
  });

  await logActivity({
    projectId: input.projectId,
    agentId: input.agentId,
    taskId: result.task.id,
    type: shouldStart ? "task.started" : "task.created",
    message: shouldStart
      ? `started working on “${result.task.title}”`
      : `created task “${result.task.title}”`,
    metadata: { status: result.task.status, source: input.source },
  });

  emitProjectBoardChanged(input.projectId, "task.created", {
    taskId: result.task.id,
  });
  return result;
}

export async function updateTask(input: {
  projectId: string;
  task: Task;
  patch: TaskUpdateInput | AgentTaskUpdateInput;
  actor: "agent" | "user";
  agent?: Agent | null;
  note?: string;
}): Promise<Task> {
  const { task, patch, projectId } = input;
  const now = new Date();
  const previousStatus = task.status;

  const values: Partial<typeof tasks.$inferInsert> = {
    updatedAt: now,
  };

  if ("title" in patch && patch.title !== undefined) values.title = patch.title;
  if ("description" in patch && patch.description !== undefined) {
    values.description = patch.description;
  }
  if ("priority" in patch && patch.priority !== undefined) {
    values.priority = patch.priority;
  }
  if ("agentId" in patch && patch.agentId !== undefined) {
    values.agentId = patch.agentId;
  }
  if (patch.progress !== undefined) values.progress = patch.progress;

  if (patch.status !== undefined) {
    values.status = patch.status;
    if (patch.status === "in_progress" && !task.startedAt) {
      values.startedAt = now;
      values.completedAt = null;
    }
    if (patch.status === "done") {
      values.progress = 100;
      values.completedAt = now;
      if (!task.startedAt) values.startedAt = now;
    }
    if (patch.status !== "done" && task.completedAt) {
      values.completedAt = null;
    }
  }

  const [updated] = await db
    .update(tasks)
    .set(values)
    .where(and(eq(tasks.id, task.id), eq(tasks.projectId, projectId)))
    .returning();

  if (!updated) throw new Error("Task not found during update");

  const effectiveAgentId =
    values.agentId !== undefined ? values.agentId : task.agentId;

  if (effectiveAgentId) {
    const agentRow = await db.query.agents.findFirst({
      where: eq(agents.id, effectiveAgentId),
    });
    if (values.status === "in_progress") {
      await db
        .update(agents)
        .set({
          status: "working",
          currentTaskId: updated.id,
          lastSeenAt: now,
          updatedAt: now,
        })
        .where(eq(agents.id, effectiveAgentId));
    } else if (
      (values.status === "done" ||
        values.status === "review" ||
        values.status === "blocked" ||
        values.status === "backlog") &&
      agentRow?.currentTaskId === updated.id
    ) {
      await db
        .update(agents)
        .set({
          status: "idle",
          currentTaskId: null,
          lastSeenAt: now,
          updatedAt: now,
        })
        .where(eq(agents.id, effectiveAgentId));
    }
  }

  const statusChanged = patch.status && patch.status !== previousStatus;
  let message = `updated “${updated.title}”`;
  let type = "task.updated";
  if (statusChanged) {
    const labels: Record<Task["status"], string> = {
      backlog: "moved back to backlog",
      in_progress: "started working on",
      blocked: "blocked",
      review: "sent to review",
      done: "completed",
    };
    message = `${labels[updated.status]} “${updated.title}”`;
    type =
      updated.status === "done"
        ? "task.completed"
        : updated.status === "in_progress"
          ? "task.started"
          : "task.updated";
  } else if (patch.progress !== undefined) {
    message = `updated progress on “${updated.title}” to ${patch.progress}%`;
  }

  if (input.note) {
    message = `${message} — ${input.note}`;
  }

  await logActivity({
    projectId,
    agentId: effectiveAgentId,
    taskId: updated.id,
    type,
    message,
    metadata: {
      from: previousStatus,
      to: updated.status,
      progress: updated.progress,
      actor: input.actor,
    },
  });

  emitProjectBoardChanged(projectId, "task.updated", {
    taskId: updated.id,
    status: updated.status,
  });

  if (effectiveAgentId) {
    emitProjectBoardChanged(projectId, "agent.updated", {
      agentId: effectiveAgentId,
    });
  }

  return updated;
}


export async function setStepStatus(input: {
  projectId: string;
  task: Task;
  step: TaskStep;
  status: TaskStep["status"];
  agentId?: string | null;
}): Promise<TaskStep> {
  const now = new Date();
  const [updated] = await db
    .update(taskSteps)
    .set({
      status: input.status,
      updatedAt: now,
      completedAt:
        input.status === "done" || input.status === "skipped" ? now : null,
    })
    .where(
      and(eq(taskSteps.id, input.step.id), eq(taskSteps.taskId, input.task.id)),
    )
    .returning();

  if (!updated) throw new Error("Step not found during update");

  const steps = await db
    .select()
    .from(taskSteps)
    .where(eq(taskSteps.taskId, input.task.id));
  const closed = steps.filter(
    (step) => step.status === "done" || step.status === "skipped",
  ).length;
  const progress =
    steps.length === 0 ? input.task.progress : Math.round((closed / steps.length) * 100);

  await db
    .update(tasks)
    .set({ progress, updatedAt: now })
    .where(eq(tasks.id, input.task.id));

  await logActivity({
    projectId: input.projectId,
    agentId: input.agentId,
    taskId: input.task.id,
    type: "task.step",
    message: `marked step “${updated.title}” as ${input.status.replace("_", " ")}`,
    metadata: { progress },
  });

  emitProjectBoardChanged(input.projectId, "task.updated", {
    taskId: input.task.id,
    stepId: updated.id,
  });

  return updated;
}

export async function listProjectTasks(
  projectId: string,
  limit = 50,
): Promise<
  Array<
    Task & {
      steps: Array<Pick<TaskStep, "id" | "title" | "status" | "position">>;
    }
  >
> {
  const rows = await db.query.tasks.findMany({
    where: eq(tasks.projectId, projectId),
    orderBy: (table, { desc }) => [desc(table.updatedAt)],
    limit,
  });
  if (rows.length === 0) return [];
  const steps = await db
    .select()
    .from(taskSteps)
    .where(inArray(taskSteps.taskId, rows.map((task) => task.id)))
    .orderBy(taskSteps.position);
  const stepsByTask = new Map<string, TaskStep[]>();
  for (const step of steps) {
    const list = stepsByTask.get(step.taskId) ?? [];
    list.push(step);
    stepsByTask.set(step.taskId, list);
  }
  return rows.map((task) => ({
    ...task,
    steps: (stepsByTask.get(task.id) ?? []).map((step) => ({
      id: step.id,
      title: step.title,
      status: step.status,
      position: step.position,
    })),
  }));
}

export async function getTaskForProject(
  taskId: string,
  projectId: string,
): Promise<Task> {
  const task = await db.query.tasks.findFirst({
    where: and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)),
  });
  if (!task) {
    const { ApiError } = await import("@/lib/http");
    throw new ApiError(404, "TASK_NOT_FOUND", "Task not found.");
  }
  return task;
}

export async function getStepForTask(
  stepId: string,
  taskId: string,
): Promise<TaskStep> {
  const step = await db.query.taskSteps.findFirst({
    where: and(eq(taskSteps.id, stepId), eq(taskSteps.taskId, taskId)),
  });
  if (!step) {
    const { ApiError } = await import("@/lib/http");
    throw new ApiError(404, "STEP_NOT_FOUND", "Step not found.");
  }
  return step;
}
