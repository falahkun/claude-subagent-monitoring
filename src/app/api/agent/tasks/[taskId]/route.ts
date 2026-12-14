import {
  apiRoute,
  checkRateLimit,
  jsonOk,
  parseJson,
} from "@/lib/http";
import { authenticateAgent } from "@/features/access/server/guards";
import {
  getTaskForProject,
  updateTask,
} from "@/features/tasks/server/tasks";
import { AgentTaskUpdateSchema } from "@/features/tasks/validation";

type Context = { params: Promise<{ taskId: string }> };

export const PATCH = apiRoute<Context>(
  "PATCH /api/agent/tasks/:taskId",
  async (request, context) => {
    const { project, agent } = await authenticateAgent(request);
    checkRateLimit(request, "agent-task-update", agent.id, 240, 60_000);
    const { taskId } = await context.params;
    const task = await getTaskForProject(taskId, project.id);
    const input = await parseJson(request, AgentTaskUpdateSchema);
    const updated = await updateTask({
      projectId: project.id,
      task,
      patch: input,
      actor: "agent",
      agent,
      note: input.note,
    });
    return jsonOk({
      task: {
        id: updated.id,
        title: updated.title,
        status: updated.status,
        progress: updated.progress,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  },
);
