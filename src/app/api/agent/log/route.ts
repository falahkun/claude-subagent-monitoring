import { apiRoute, checkRateLimit, jsonOk, parseJson } from "@/lib/http";
import { authenticateAgent } from "@/features/access/server/guards";
import { AgentLogSchema } from "@/features/agents/validation";
import { logActivity } from "@/features/activity/server/activity-service";

export const POST = apiRoute("POST /api/agent/log", async (request) => {
  const { project, agent } = await authenticateAgent(request);
  checkRateLimit(request, "agent-log", agent.id, 120, 60_000);
  const input = await parseJson(request, AgentLogSchema);
  const activity = await logActivity({
    projectId: project.id,
    agentId: agent.id,
    taskId: input.taskId,
    type: input.type,
    message: input.message,
    metadata: input.metadata,
  });
  return jsonOk({
    activity: {
      id: activity?.id,
      type: activity?.type,
      createdAt: activity?.createdAt.toISOString(),
    },
  });
});
