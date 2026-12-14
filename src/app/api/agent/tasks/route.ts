import { apiRoute, checkRateLimit, jsonOk, parseJson } from "@/lib/http";
import { authenticateAgent } from "@/features/access/server/guards";
import {
  createTask,
  listProjectTasks,
} from "@/features/tasks/server/tasks";
import { AgentTaskCreateSchema } from "@/features/tasks/validation";

export const GET = apiRoute("GET /api/agent/tasks", async (request) => {
  const { project, agent } = await authenticateAgent(request);
  checkRateLimit(request, "agent-task-list", agent.id, 120, 60_000);
  const tasks = await listProjectTasks(project.id);
  return jsonOk({
    tasks: tasks.map((task) => ({
      ...task,
      startedAt: task.startedAt?.toISOString() ?? null,
      completedAt: task.completedAt?.toISOString() ?? null,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    })),
  });
});

export const POST = apiRoute("POST /api/agent/tasks", async (request) => {
  const { project, agent } = await authenticateAgent(request);
  checkRateLimit(request, "agent-task-create", agent.id, 120, 60_000);
  const input = await parseJson(request, AgentTaskCreateSchema);
  const { task, steps } = await createTask({
    projectId: project.id,
    agentId: agent.id,
    source: "agent",
    data: input,
    start: input.start,
  });
  return jsonOk(
    {
      task: {
        id: task.id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        progress: task.progress,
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
});
