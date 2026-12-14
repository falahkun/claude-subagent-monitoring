import { eq } from "drizzle-orm";
import {
  ApiError,
  apiRoute,
  assertSameOrigin,
  checkRateLimit,
  jsonOk,
  parseJson,
} from "@/lib/http";
import { assertUuidParam, requireProjectAccess } from "@/features/access/server/guards";
import { db } from "@/lib/db";
import { agents, tasks } from "@/lib/db/schema";
import {
  getTaskForProject,
  updateTask,
} from "@/features/tasks/server/tasks";
import { logActivity } from "@/features/activity/server/activity-service";
import { emitProjectBoardChanged } from "@/features/realtime/server/emitter";
import { TaskUpdateSchema } from "@/features/tasks/validation";

type Context = { params: Promise<{ projectId: string; taskId: string }> };

export const PATCH = apiRoute<Context>(
  "PATCH /api/projects/:id/tasks/:taskId",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId, taskId } = await context.params;
    const projectUuid = assertUuidParam(projectId, "projectId");
    const taskUuid = assertUuidParam(taskId, "taskId");
    const { user, project } = await requireProjectAccess(projectUuid, {
      write: true,
    });
    checkRateLimit(request, "task-update", user.id, 240, 60_000);
    const task = await getTaskForProject(taskUuid, project.id);
    const input = await parseJson(request, TaskUpdateSchema);

    if (input.agentId) {
      const agent = await db.query.agents.findFirst({
        where: eq(agents.id, input.agentId),
      });
      if (!agent || agent.projectId !== project.id) {
        throw new ApiError(
          422,
          "INVALID_AGENT",
          "Agent does not belong to this project.",
        );
      }
    }

    const updated = await updateTask({
      projectId: project.id,
      task,
      patch: input,
      actor: "user",
    });
    return jsonOk({
      task: {
        id: updated.id,
        title: updated.title,
        status: updated.status,
        priority: updated.priority,
        progress: updated.progress,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  },
);

export const DELETE = apiRoute<Context>(
  "DELETE /api/projects/:id/tasks/:taskId",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId, taskId } = await context.params;
    const projectUuid = assertUuidParam(projectId, "projectId");
    const taskUuid = assertUuidParam(taskId, "taskId");
    const { user, project } = await requireProjectAccess(projectUuid, {
      write: true,
    });
    checkRateLimit(request, "task-delete", user.id, 60, 60_000);
    const task = await getTaskForProject(taskUuid, project.id);

    await db.delete(tasks).where(eq(tasks.id, task.id));
    await logActivity({
      projectId: project.id,
      taskId: null,
      type: "task.deleted",
      message: `deleted task “${task.title}”`,
      metadata: { actor: "user" },
    });
    emitProjectBoardChanged(project.id, "task.deleted", { taskId: task.id });
    return jsonOk({ deleted: true, id: task.id });
  },
);
