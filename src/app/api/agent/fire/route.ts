import { and, eq } from "drizzle-orm";
import { ApiError, apiRoute, jsonOk } from "@/lib/http";
import { authenticateAgent } from "@/features/access/server/guards";
import { db } from "@/lib/db";
import { agents, type Agent } from "@/lib/db/schema";
import { fireAgent } from "@/features/agents/server/agent-service";
import { AgentFireSchema } from "@/features/agents/validation";

export const POST = apiRoute("POST /api/agent/fire", async (request) => {
  const { project, agent: caller } = await authenticateAgent(request, {
    requireAgent: false,
  });

  const raw = await request.json().catch(() => ({}));
  const input = AgentFireSchema.parse(raw ?? {});

  let target: Agent | undefined = caller;
  if (input.agentId) {
    target = await db.query.agents.findFirst({
      where: and(
        eq(agents.id, input.agentId),
        eq(agents.projectId, project.id),
      ),
    });
  } else if (input.name) {
    target = await db.query.agents.findFirst({
      where: and(
        eq(agents.name, input.name),
        eq(agents.projectId, project.id),
      ),
    });
  }

  if (!target) {
    throw new ApiError(
      404,
      "NOT_FOUND",
      input.agentId || input.name
        ? "Agent not found in this project."
        : "Provide agentId, name, or X-Agent-Id.",
    );
  }

  const result = await fireAgent(project, target, {
    actor: "agent",
    reason: input.reason,
  });
  return jsonOk(result);
});
