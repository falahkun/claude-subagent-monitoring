import { randomUUID } from "node:crypto";
import { apiRoute, assertSameOrigin, checkRateLimit, jsonOk, parseJson } from "@/lib/http";
import { requireUser } from "@/features/access/server/guards";

import { db } from "@/lib/db";
import { activities, projects } from "@/lib/db/schema";
import { generateApiKey } from "@/lib/security/api-keys";
import { getProjectSummaries } from "@/features/projects/server/board";
import { ProjectCreateSchema } from "@/features/projects/validation";

export const POST = apiRoute("POST /api/projects", async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  checkRateLimit(request, "project-create", user.id, 20, 60 * 60 * 1000);
  const input = await parseJson(request, ProjectCreateSchema);

  const id = randomUUID();
  const apiKey = generateApiKey(id);

  const [project] = await db
    .insert(projects)
    .values({
      id,
      ownerId: user.id,
      name: input.name,
      description: input.description ?? "",
      secretKeyEnc: apiKey.encrypted,
      secretKeyHash: apiKey.hash,
      secretKeyPreview: apiKey.preview,
    })
    .returning();

  await db.insert(activities).values({
    projectId: project.id,
    type: "project.created",
    message: "created the project",
    metadata: { actor: "user" },
  });

  return jsonOk(
    {
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        accent: project.accent,
        onboardedAt: null,
        createdAt: project.createdAt.toISOString(),
      },
      secretKey: apiKey.key,
    },
    201,
  );
});

export const GET = apiRoute("GET /api/projects", async (request) => {
  const user = await requireUser();
  checkRateLimit(request, "projects-list", user.id, 180, 60_000);
  const list = await getProjectSummaries(user.id);
  return jsonOk({ projects: list });
});
