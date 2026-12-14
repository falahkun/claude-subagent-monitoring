import { and, eq } from "drizzle-orm";
import {
  ApiError,
  apiRoute,
  assertSameOrigin,
  checkRateLimit,
  jsonOk,
} from "@/lib/http";
import {
  assertUuidParam,
  requireProjectAccess,
} from "@/features/access/server/guards";
import { db } from "@/lib/db";
import { agents } from "@/lib/db/schema";
import { fireAgent } from "@/features/agents/server/agent-service";
import { AgentDisconnectSchema } from "@/features/agents/validation";

type Context = { params: Promise<{ projectId: string; agentId: string }> };

export const DELETE = apiRoute<Context>(
  "DELETE /api/projects/:id/agents/:agentId",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId, agentId } = await context.params;
    const projectUuid = assertUuidParam(projectId, "projectId");
    const agentUuid = assertUuidParam(agentId, "agentId");

    const { user, project } = await requireProjectAccess(projectUuid, {
      write: true,
    });
    checkRateLimit(request, "agent-fire", user.id, 60, 60_000);

    const agent = await db.query.agents.findFirst({
      where: and(eq(agents.id, agentUuid), eq(agents.projectId, project.id)),
    });
    if (!agent) {
      throw new ApiError(404, "NOT_FOUND", "Agent not found.");
    }

    const raw = await request.json().catch(() => ({}));
    const input = AgentDisconnectSchema.parse(raw ?? {});

    const result = await fireAgent(project, agent, {
      actor: "user",
      reason: input.reason,
    });
    return jsonOk(result);
  },
);
