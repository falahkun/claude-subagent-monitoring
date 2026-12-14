import {
  apiRoute,
  assertSameOrigin,
  checkRateLimit,
  jsonOk,
  parseJson,
} from "@/lib/http";
import {
  assertUuidParam,
  requireProjectAccess,
} from "@/features/access/server/guards";
import {
  getStepForTask,
  getTaskForProject,
  setStepStatus,
} from "@/features/tasks/server/tasks";
import { AgentStepUpdateSchema } from "@/features/tasks/validation";

type Context = {
  params: Promise<{ projectId: string; taskId: string; stepId: string }>;
};

export const PATCH = apiRoute<Context>(
  "PATCH /api/projects/:id/tasks/:taskId/steps/:stepId",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId, taskId, stepId } = await context.params;
    const projectUuid = assertUuidParam(projectId, "projectId");
    const taskUuid = assertUuidParam(taskId, "taskId");
    const stepUuid = assertUuidParam(stepId, "stepId");
    const { user, project } = await requireProjectAccess(projectUuid, {
      write: true,
    });
    checkRateLimit(request, "step-update-user", user.id, 240, 60_000);
    const task = await getTaskForProject(taskUuid, project.id);
    const step = await getStepForTask(stepUuid, task.id);
    const input = await parseJson(request, AgentStepUpdateSchema);
    const updated = await setStepStatus({
      projectId: project.id,
      task,
      step,
      status: input.status,
    });
    return jsonOk({
      step: {
        id: updated.id,
        title: updated.title,
        status: updated.status,
      },
    });
  },
);
