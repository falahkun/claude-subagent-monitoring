import { apiRoute, checkRateLimit, jsonOk } from "@/lib/http";
import { assertUuidParam, requireProjectAccess } from "@/features/access/server/guards";

import { getBoardData } from "@/features/projects/server/board";

type Context = { params: Promise<{ projectId: string }> };

export const GET = apiRoute<Context>(
  "GET /api/projects/:id/board",
  async (request, context) => {
    const { projectId } = await context.params;
    const id = assertUuidParam(projectId, "projectId");
    const { user, project, isOwner } = await requireProjectAccess(id);
    checkRateLimit(request, "board-read", user.id, 240, 60_000);
    const data = await getBoardData(project, user, isOwner);
    return jsonOk(data);
  },
);
