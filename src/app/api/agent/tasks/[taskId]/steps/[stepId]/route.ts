import {
  apiRoute,
  checkRateLimit,
  jsonOk,
  parseJson,
} from "@/lib/http";
import { authenticateAgent } from "@/features/access/server/guards";
import {
  getStepForTask,
  getTaskForProject,
  setStepStatus,
} from "@/features/tasks/server/tasks";
import { AgentStepUpdateSchema } from "@/features/tasks/validation";

type Context = { params: Promise<{ taskId: string; stepId: string }> };

export const PATCH = apiRoute<Context>(
  "PATCH /api/agent/tasks/:taskId/steps/:stepId",
  async (request, context) => {
    const { project, agent } = await authenticateAgent(request);
    checkRateLimit(request, "agent-step-update", agent.id, 240, 60_000);
    const { taskId, stepId } = await context.params;
    const task = await getTaskForProject(taskId, project.id);
    const step = await getStepForTask(stepId, task.id);
    const input = await parseJson(request, AgentStepUpdateSchema);
    const updated = await setStepStatus({
      projectId: project.id,
      task,
      step,
      status: input.status,
      agentId: agent.id,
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
