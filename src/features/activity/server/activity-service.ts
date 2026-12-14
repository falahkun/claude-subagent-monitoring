import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { activities, projects } from "@/lib/db/schema";
import { emitProjectBoardChanged } from "@/features/realtime/server/emitter";

export async function touchProject(projectId: string): Promise<void> {
  await db
    .update(projects)
    .set({ updatedAt: new Date() })
    .where(eq(projects.id, projectId));
}

export async function logActivity(input: {
  projectId: string;
  agentId?: string | null;
  taskId?: string | null;
  type: string;
  message: string;
  metadata?: Record<string, unknown>;
}) {
  const [activity] = await db
    .insert(activities)
    .values({
      projectId: input.projectId,
      agentId: input.agentId ?? null,
      taskId: input.taskId ?? null,
      type: input.type,
      message: input.message,
      metadata: input.metadata ?? {},
    })
    .returning();
  await touchProject(input.projectId);
  emitProjectBoardChanged(input.projectId, "activity.created", {
    activityId: activity?.id,
    type: input.type,
  });
  return activity;
}
