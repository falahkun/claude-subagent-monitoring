import { eq } from "drizzle-orm";
import { apiRoute, assertSameOrigin, checkRateLimit, jsonOk } from "@/lib/http";
import { assertUuidParam, requireProjectAccess } from "@/features/access/server/guards";

import { db } from "@/lib/db";
import { activities, projects } from "@/lib/db/schema";
import { generateApiKey } from "@/lib/security/api-keys";
import { emitProjectBoardChanged } from "@/features/realtime/server/emitter";

type Context = { params: Promise<{ projectId: string }> };

export const POST = apiRoute<Context>(
  "POST /api/projects/:id/rotate-key",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId } = await context.params;
    const id = assertUuidParam(projectId, "projectId");
    const { user, project } = await requireProjectAccess(id, { write: true });
    checkRateLimit(request, "key-rotate", user.id, 10, 60 * 60 * 1000);

    const apiKey = generateApiKey(project.id);
    await db
      .update(projects)
      .set({
        secretKeyEnc: apiKey.encrypted,
        secretKeyHash: apiKey.hash,
        secretKeyPreview: apiKey.preview,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, project.id));

    await db.insert(activities).values({
      projectId: project.id,
      type: "key.rotated",
      message: "rotated the project API key",
      metadata: { actor: "user" },
    });

    emitProjectBoardChanged(project.id, "project.updated", {
      reason: "key.rotated",
    });

    return jsonOk({ secretKey: apiKey.key, preview: apiKey.preview });
  },
);
