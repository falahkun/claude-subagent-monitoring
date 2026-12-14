import {
  apiRoute,
  checkRateLimit,
  jsonOk,
  parseJson,
} from "@/lib/http";
import { requireProjectApiKey } from "@/features/access/server/guards";
import {
  connectAgent,
  MAX_AGENTS_PER_PROJECT,
} from "@/features/agents/server/agent-service";
import { AgentConnectSchema } from "@/features/agents/validation";

export const POST = apiRoute("POST /api/agent/connect", async (request) => {
  const input = await parseJson(request, AgentConnectSchema);
  const project = await requireProjectApiKey(request, input.projectId);
  checkRateLimit(request, "agent-connect", project.id, 60, 60_000);

  const { agent, isNew } = await connectAgent(project, input);

  return jsonOk({
    agent: {
      id: agent.id,
      name: agent.name,
      provider: agent.provider,
      role: agent.role,
      skin: agent.skin,
      deskIndex: agent.deskIndex,
      status: agent.status,
    },
    project: { id: project.id, name: project.name },
    workspace: {
      maxAgents: MAX_AGENTS_PER_PROJECT,
      desks: MAX_AGENTS_PER_PROJECT,
      behaviors: ["working", "idle", "walking", "eating", "sleep", "lovely", "ideas"],
    },
    isNew,
    headers: {
      "X-Agent-Id": agent.id,
      "X-Project-Id": project.id,
    },
    next: {
      createTask: "POST /api/agent/tasks",
      heartbeat: "POST /api/agent/heartbeat",
      disconnect: "POST /api/agent/disconnect",
    },
  });
});
