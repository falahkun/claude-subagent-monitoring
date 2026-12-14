import {
  apiRoute,
  assertSameOrigin,
  checkRateLimit,
  jsonOk,
  parseJson,
} from "@/lib/http";
import { assertUuidParam, requireProjectAccess } from "@/features/access/server/guards";
import { createTask } from "@/features/tasks/server/tasks";
import { TaskCreateSchema } from "@/features/tasks/validation";

type Context = { params: Promise<{ projectId: string }> };

export const POST = apiRoute<Context>(
  "POST /api/projects/:id/tasks",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId } = await context.params;
    const id = assertUuidParam(projectId, "projectId");
    const { user, project } = await requireProjectAccess(id, { write: true });
    checkRateLimit(request, "task-create", user.id, 120, 60_000);
    const input = await parseJson(request, TaskCreateSchema);
    const { task, steps } = await createTask({
      projectId: project.id,
      source: "user",
      data: input,
    });
    return jsonOk(
      {
        task: {
          id: task.id,
          title: task.title,
          status: task.status,
          priority: task.priority,
          createdAt: task.createdAt.toISOString(),
        },
        steps: steps.map((step) => ({
          id: step.id,
          title: step.title,
          status: step.status,
          position: step.position,
        })),
      },
      201,
    );
  },
);
