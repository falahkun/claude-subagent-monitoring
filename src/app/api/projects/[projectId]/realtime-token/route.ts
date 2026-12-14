import { apiRoute, assertSameOrigin, checkRateLimit, jsonOk } from "@/lib/http";
import { assertUuidParam, requireProjectAccess } from "@/features/access/server/guards";

import { createRealtimeToken } from "@/lib/security/realtime-token";

type Context = { params: Promise<{ projectId: string }> };

export const POST = apiRoute<Context>(
  "POST /api/projects/:id/realtime-token",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId } = await context.params;
    const id = assertUuidParam(projectId, "projectId");
    const { user } = await requireProjectAccess(id);
    checkRateLimit(request, "realtime-token", user.id, 60, 60_000);
    const token = createRealtimeToken({
      projectId: id,
      userId: user.id,
      role: user.role,
    });
    return jsonOk(token);
  },
);
