import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { agents, projects } from "@/lib/db/schema";
import type { Agent, Project } from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import { logActivity } from "@/features/activity/server/activity-service";
import { emitProjectBoardChanged } from "@/features/realtime/server/emitter";
import { MAX_AGENTS } from "@/features/agents/constants";
import type { AgentConnectInput } from "@/features/agents/validation";

export const MAX_AGENTS_PER_PROJECT = MAX_AGENTS;

const SKINS = new Set([
  "mocha",
  "mint",
  "sky",
  "rose",
  "grape",
  "charcoal",
  "butter",
  "peach",
]);

export function normalizeSkin(skin: string): string {
  return SKINS.has(skin) ? skin : "mocha";
}

export async function connectAgent(
  project: Project,
  input: AgentConnectInput,
): Promise<{ agent: Agent; isNew: boolean }> {
  const existing = await db.query.agents.findFirst({
    where: and(eq(agents.projectId, project.id), eq(agents.name, input.name)),
  });

  let assignedDesk = existing?.deskIndex ?? 0;

  if (!existing) {
    const current = await db
      .select({ deskIndex: agents.deskIndex })
      .from(agents)
      .where(eq(agents.projectId, project.id));
    if (current.length >= MAX_AGENTS_PER_PROJECT) {
      throw new ApiError(
        409,
        "AGENT_LIMIT_REACHED",
        `This project already has ${MAX_AGENTS_PER_PROJECT} agents. Disconnect one or use a different project.`,
      );
    }
    const used = new Set(current.map((agent) => agent.deskIndex));
    let deskIndex = 0;
    while (used.has(deskIndex) && deskIndex < MAX_AGENTS_PER_PROJECT) {
      deskIndex += 1;
    }
    if (deskIndex >= MAX_AGENTS_PER_PROJECT) deskIndex = current.length;
    assignedDesk = deskIndex;
    input.skin = normalizeSkin(input.skin);
    input.metadata = sanitizeMetadata(input.metadata);
  }

  const now = new Date();
  const [agent] = await db
    .insert(agents)
    .values({
      projectId: project.id,
      name: input.name,
      provider: input.provider,
      role: input.role,
      skin: input.skin,
      deskIndex: assignedDesk,
      status: "idle",
      lastSeenAt: now,
      metadata: input.metadata,
    })
    .onConflictDoUpdate({
      target: [agents.projectId, agents.name],
      set: {
        provider: input.provider,
        role: input.role,
        skin: normalizeSkin(input.skin),
        status: "idle",
        lastSeenAt: now,
        metadata: sanitizeMetadata(input.metadata),
        updatedAt: now,
      },
    })
    .returning();

  if (project.onboardedAt === null) {
    await db
      .update(projects)
      .set({ onboardedAt: now, updatedAt: now })
      .where(eq(projects.id, project.id));
  }

  await logActivity({
    projectId: project.id,
    agentId: agent.id,
    type: existing ? "agent.reconnected" : "agent.connected",
    message: existing
      ? `reconnected from ${input.provider}`
      : `connected from ${input.provider} and took desk ${agent.deskIndex + 1}`,
    metadata: { provider: input.provider, role: input.role, skin: agent.skin },
  });

  emitProjectBoardChanged(project.id, "agent.connected", {
    agentId: agent.id,
    name: agent.name,
    skin: agent.skin,
    deskIndex: agent.deskIndex,
  });

  return { agent, isNew: !existing };
}

export async function heartbeatAgent(
  project: Project,
  agent: Agent,
  data: {
    status?: "connecting" | "idle" | "working" | "offline";
    currentTaskId?: string | null;
  },
): Promise<Agent> {
  const now = new Date();
  const nextStatus =
    data.status === "connecting" || data.status === "offline"
      ? "idle"
      : (data.status ?? agent.status);

  const [updated] = await db
    .update(agents)
    .set({
      status: nextStatus,
      lastSeenAt: now,
      updatedAt: now,
      ...(data.currentTaskId !== undefined
        ? { currentTaskId: data.currentTaskId }
        : {}),
    })
    .where(and(eq(agents.id, agent.id), eq(agents.projectId, project.id)))
    .returning();

  if (updated && updated.status !== agent.status) {
    emitProjectBoardChanged(project.id, "agent.updated", {
      agentId: updated.id,
      status: updated.status,
    });
  }
  return updated;
}

export async function disconnectAgent(
  project: Project,
  agent: Agent,
  reason?: string,
): Promise<void> {
  const now = new Date();
  await db
    .update(agents)
    .set({
      status: "offline",
      currentTaskId: null,
      updatedAt: now,
    })
    .where(and(eq(agents.id, agent.id), eq(agents.projectId, project.id)));

  await logActivity({
    projectId: project.id,
    agentId: agent.id,
    type: "agent.disconnected",
    message: reason ? `disconnected — ${reason}` : "disconnected",
    metadata: { reason: reason ?? null },
  });
  emitProjectBoardChanged(project.id, "agent.disconnected", {
    agentId: agent.id,
  });
}

export async function fireAgent(
  project: Project,
  agent: Agent,
  options: { actor: "user" | "agent"; reason?: string },
): Promise<{ fired: true; agentId: string; name: string }> {
  await db
    .delete(agents)
    .where(and(eq(agents.id, agent.id), eq(agents.projectId, project.id)));

  const reason = options.reason?.trim();
  await logActivity({
    projectId: project.id,
    agentId: null,
    type: "agent.fired",
    message: reason
      ? `fired ${agent.name} (desk ${agent.deskIndex + 1}) — ${reason}`
      : `fired ${agent.name} (desk ${agent.deskIndex + 1})`,
    metadata: {
      actor: options.actor,
      agentName: agent.name,
      deskIndex: agent.deskIndex,
      reason: reason || null,
    },
  });

  emitProjectBoardChanged(project.id, "agent.fired", {
    agentId: agent.id,
    name: agent.name,
  });

  return {
    fired: true,
    agentId: agent.id,
    name: agent.name,
  };
}

function sanitizeMetadata(
  metadata: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!metadata) return {};
  const json = JSON.stringify(metadata);
  if (json.length > 4000) return { truncated: true };
  return metadata;
}
