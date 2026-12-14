import { apiRoute, checkRateLimit, jsonOk, parseJson } from "@/lib/http";
import { authenticateAgent } from "@/features/access/server/guards";
import { heartbeatAgent } from "@/features/agents/server/agent-service";
import { AgentHeartbeatSchema } from "@/features/agents/validation";

export const POST = apiRoute("POST /api/agent/heartbeat", async (request) => {
  const { project, agent } = await authenticateAgent(request);
  checkRateLimit(request, "agent-heartbeat", agent.id, 240, 60_000);
  const input = await parseJson(request, AgentHeartbeatSchema);
  const updated = await heartbeatAgent(project, agent, input);
  return jsonOk({
    agent: { id: updated.id, status: updated.status },
    serverTime: new Date().toISOString(),
  });
});
