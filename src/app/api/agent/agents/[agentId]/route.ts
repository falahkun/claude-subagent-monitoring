import { and, eq } from "drizzle-orm";
import { ApiError, apiRoute, jsonOk } from "@/lib/http";
import {
  assertUuidParam,
  authenticateAgent,
} from "@/features/access/server/guards";
import { db } from "@/lib/db";
import { agents } from "@/lib/db/schema";
import { fireAgent } from "@/features/agents/server/agent-service";
import { AgentDisconnectSchema } from "@/features/agents/validation";

type Context = { params: Promise<{ agentId: string }> };

export const DELETE = apiRoute<Context>(
  "DELETE /api/agent/agents/:agentId",
  async (request, context) => {
    const { project } = await authenticateAgent(request, {
      requireAgent: false,
    });
    const { agentId } = await context.params;
    const agentUuid = assertUuidParam(agentId, "agentId");

    const agent = await db.query.agents.findFirst({
      where: and(eq(agents.id, agentUuid), eq(agents.projectId, project.id)),
    });
    if (!agent) {
      throw new ApiError(404, "NOT_FOUND", "Agent not found.");
    }

    const raw = await request.json().catch(() => ({}));
    const input = AgentDisconnectSchema.parse(raw ?? {});

    const result = await fireAgent(project, agent, {
      actor: "agent",
      reason: input.reason,
    });
    return jsonOk(result);
  },
);
