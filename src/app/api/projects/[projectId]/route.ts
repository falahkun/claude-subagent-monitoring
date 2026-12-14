import { eq } from "drizzle-orm";
import { apiRoute, assertSameOrigin, checkRateLimit, jsonOk, parseJson } from "@/lib/http";
import { assertUuidParam, requireProjectAccess } from "@/features/access/server/guards";

import { db } from "@/lib/db";
import { activities, projects } from "@/lib/db/schema";
import { emitProjectBoardChanged } from "@/features/realtime/server/emitter";
import { ProjectUpdateSchema } from "@/features/projects/validation";

type Context = { params: Promise<{ projectId: string }> };

export const GET = apiRoute<Context>(
  "GET /api/projects/:id",
  async (_request, context) => {
    const { projectId } = await context.params;
    const id = assertUuidParam(projectId, "projectId");
    const { project, isOwner } = await requireProjectAccess(id);
    return jsonOk({
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        accent: project.accent,
        ownerId: project.ownerId,
        onboardedAt: project.onboardedAt?.toISOString() ?? null,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
      },
      isOwner,
    });
  },
);

export const PATCH = apiRoute<Context>(
  "PATCH /api/projects/:id",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId } = await context.params;
    const id = assertUuidParam(projectId, "projectId");
    const { user, project } = await requireProjectAccess(id, { write: true });
    checkRateLimit(request, "project-update", user.id, 60, 60_000);
    const input = await parseJson(request, ProjectUpdateSchema);

    const [updated] = await db
      .update(projects)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, project.id))
      .returning();

    await db.insert(activities).values({
      projectId: project.id,
      type: "project.updated",
      message: "updated project settings",
      metadata: { actor: "user" },
    });

    emitProjectBoardChanged(project.id, "project.updated", {
      projectId: project.id,
    });

    return jsonOk({
      project: {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  },
);

export const DELETE = apiRoute<Context>(
  "DELETE /api/projects/:id",
  async (request, context) => {
    assertSameOrigin(request);
    const { projectId } = await context.params;
    const id = assertUuidParam(projectId, "projectId");
    const { user, project } = await requireProjectAccess(id, { write: true });
    checkRateLimit(request, "project-delete", user.id, 10, 60_000);
    await db.delete(projects).where(eq(projects.id, project.id));
    return jsonOk({ deleted: true, id: project.id });
  },
);
