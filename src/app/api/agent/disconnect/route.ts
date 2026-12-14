import { apiRoute, jsonOk } from "@/lib/http";
import { authenticateAgent } from "@/features/access/server/guards";
import { disconnectAgent } from "@/features/agents/server/agent-service";
import { AgentDisconnectSchema } from "@/features/agents/validation";

export const POST = apiRoute("POST /api/agent/disconnect", async (request) => {
  const { project, agent } = await authenticateAgent(request);
  const raw = await request.json().catch(() => ({}));
  const input = AgentDisconnectSchema.parse(raw ?? {});
  await disconnectAgent(project, agent, input.reason);
  return jsonOk({ disconnected: true, agentId: agent.id });
});
