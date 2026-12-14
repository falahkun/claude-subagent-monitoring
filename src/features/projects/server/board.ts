import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  activities,
  agents,
  projects,
  taskSteps,
  tasks,
} from "@/lib/db/schema";
import type { Project, User } from "@/lib/db/schema";
import { decryptSecret } from "@/lib/security/api-keys";
import type {
  BoardActivity,
  BoardAgent,
  BoardData,
  BoardStats,
  BoardTask,
  ProjectSummary,
} from "@/features/projects/types";

const ONLINE_WINDOW_MS = 2 * 60 * 1000;

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function apiUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export async function getBoardData(
  project: Project,
  viewer: User,
  isOwner: boolean,
): Promise<BoardData> {
  const [agentRows, taskRows, activityRows] = await Promise.all([
    db
      .select()
      .from(agents)
      .where(eq(agents.projectId, project.id))
      .orderBy(agents.deskIndex, agents.createdAt),
    db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, project.id))
      .orderBy(desc(tasks.updatedAt)),
    db
      .select()
      .from(activities)
      .where(eq(activities.projectId, project.id))
      .orderBy(desc(activities.createdAt))
      .limit(40),
  ]);

  const taskIds = taskRows.map((task) => task.id);
  const stepRows =
    taskIds.length > 0
      ? await db
          .select()
          .from(taskSteps)
          .where(inArray(taskSteps.taskId, taskIds))
          .orderBy(taskSteps.position, taskSteps.createdAt)
      : [];

  const agentById = new Map(agentRows.map((agent) => [agent.id, agent]));
  const now = Date.now();

  const boardAgents: BoardAgent[] = agentRows.map((agent) => {
    const online =
      agent.status !== "offline" &&
      now - new Date(agent.lastSeenAt).getTime() < ONLINE_WINDOW_MS;
    const effectiveStatus = online
      ? agent.status === "working"
        ? "working"
        : "idle"
      : "offline";
    const currentTask = agent.currentTaskId
      ? taskRows.find((task) => task.id === agent.currentTaskId)
      : undefined;
    return {
      id: agent.id,
      name: agent.name,
      provider: agent.provider,
      role: agent.role,
      skin: agent.skin,
      deskIndex: agent.deskIndex,
      status: agent.status,
      effectiveStatus,
      currentTaskId: agent.currentTaskId,
      currentTaskTitle: currentTask?.title ?? null,
      lastSeenAt: agent.lastSeenAt.toISOString(),
      createdAt: agent.createdAt.toISOString(),
      online,
    };
  });

  const stepsByTask = new Map<string, BoardTask["steps"]>();
  for (const step of stepRows) {
    const list = stepsByTask.get(step.taskId) ?? [];
    list.push({
      id: step.id,
      title: step.title,
      status: step.status,
      position: step.position,
      completedAt: toIso(step.completedAt),
    });
    stepsByTask.set(step.taskId, list);
  }

  const boardTasks: BoardTask[] = taskRows.map((task) => {
    const agent = task.agentId ? agentById.get(task.agentId) : undefined;
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      progress: task.progress,
      source: task.source,
      position: task.position,
      startedAt: toIso(task.startedAt),
      completedAt: toIso(task.completedAt),
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      agent: agent
        ? {
            id: agent.id,
            name: agent.name,
            skin: agent.skin,
            provider: agent.provider,
            status: agent.status,
          }
        : null,
      steps: stepsByTask.get(task.id) ?? [],
    };
  });

  const activityAgentById = new Map(agentRows.map((agent) => [agent.id, agent]));
  const boardActivities: BoardActivity[] = activityRows.map((activity) => {
    const agent = activity.agentId
      ? activityAgentById.get(activity.agentId)
      : undefined;
    return {
      id: activity.id,
      type: activity.type,
      message: activity.message,
      createdAt: activity.createdAt.toISOString(),
      agentName: agent?.name ?? null,
      agentSkin: agent?.skin ?? null,
      taskId: activity.taskId,
      metadata: activity.metadata ?? {},
    };
  });

  const totalSteps = stepRows.length;
  const stepsDone = stepRows.filter((step) => step.status === "done").length;
  const done = taskRows.filter((task) => task.status === "done").length;
  const stats: BoardStats = {
    totalTasks: taskRows.length,
    backlog: taskRows.filter((task) => task.status === "backlog").length,
    inProgress: taskRows.filter(
      (task) => task.status === "in_progress" || task.status === "blocked",
    ).length,
    review: taskRows.filter((task) => task.status === "review").length,
    done,
    completionRate:
      taskRows.length === 0 ? 0 : Math.round((done / taskRows.length) * 100),
    onlineAgents: boardAgents.filter((agent) => agent.online).length,
    totalAgents: boardAgents.length,
    stepsDone,
    totalSteps,
  };

  let secretKey = "";
  if (isOwner) {
    try {
      secretKey = decryptSecret(project.secretKeyEnc);
    } catch {
      secretKey = "";
    }
  }

  const base = apiUrl();
  return {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      accent: project.accent,
      ownerId: project.ownerId,
      onboardedAt: toIso(project.onboardedAt),
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    },
    viewer: { id: viewer.id, name: viewer.name, role: viewer.role },
    isOwner,
    agents: boardAgents,
    tasks: boardTasks,
    activities: boardActivities,
    stats,
    connection: isOwner
      ? {
          apiUrl: base,
          projectId: project.id,
          secretKey,
          mcpUrl: `${base}/agent-monitor-mcp.mjs`,
          skillUrl: `${base}/agent-monitor-skill.md`,
        }
      : null,
  };
}

type TaskAggregate = {
  projectId: string;
  taskCount: number;
  doneCount: number;
  openTaskCount: number;
};

type AgentRow = {
  projectId: string;
  status: string;
  lastSeenAt: Date;
};

export async function getProjectSummaries(
  userId: string,
): Promise<ProjectSummary[]> {
  const projectRows = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      accent: projects.accent,
      onboardedAt: projects.onboardedAt,
      createdAt: projects.createdAt,
    })
    .from(projects)
    .where(eq(projects.ownerId, userId))
    .orderBy(desc(projects.updatedAt));

  if (projectRows.length === 0) return [];

  const projectIds = projectRows.map((project) => project.id);

  const [taskAggregateRows, agentRows] = await Promise.all([
    db
      .select({
        projectId: tasks.projectId,
        taskCount: sql<number>`count(*)::int`,
        doneCount: sql<number>`(count(*) filter (where ${tasks.status} = 'done'))::int`,
        openTaskCount: sql<number>`(count(*) filter (where ${tasks.status} <> 'done'))::int`,
      })
      .from(tasks)
      .where(inArray(tasks.projectId, projectIds))
      .groupBy(tasks.projectId),
    db
      .select({
        projectId: agents.projectId,
        status: agents.status,
        lastSeenAt: agents.lastSeenAt,
      })
      .from(agents)
      .where(inArray(agents.projectId, projectIds)),
  ]);

  const taskAggregates = new Map<string, TaskAggregate>(
    taskAggregateRows.map((row) => [
      row.projectId,
      {
        projectId: row.projectId,
        taskCount: Number(row.taskCount),
        doneCount: Number(row.doneCount),
        openTaskCount: Number(row.openTaskCount),
      },
    ]),
  );

  const now = Date.now();
  const agentAggregates = new Map<
    string,
    { agentCount: number; onlineAgentCount: number }
  >();
  for (const agent of agentRows as AgentRow[]) {
    const current = agentAggregates.get(agent.projectId) ?? {
      agentCount: 0,
      onlineAgentCount: 0,
    };
    current.agentCount += 1;
    if (
      agent.status !== "offline" &&
      now - new Date(agent.lastSeenAt).getTime() < ONLINE_WINDOW_MS
    ) {
      current.onlineAgentCount += 1;
    }
    agentAggregates.set(agent.projectId, current);
  }

  return projectRows.map((row) => {
    const taskAggregate = taskAggregates.get(row.id);
    const agentAggregate = agentAggregates.get(row.id);
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      accent: row.accent,
      onboardedAt: toIso(row.onboardedAt),
      createdAt: row.createdAt.toISOString(),
      taskCount: taskAggregate?.taskCount ?? 0,
      doneCount: taskAggregate?.doneCount ?? 0,
      agentCount: agentAggregate?.agentCount ?? 0,
      onlineAgentCount: agentAggregate?.onlineAgentCount ?? 0,
      openTaskCount: taskAggregate?.openTaskCount ?? 0,
    };
  });
}

export async function projectBelongsToUser(
  projectId: string,
  userId: string,
): Promise<boolean> {
  const row = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)))
    .limit(1);
  return row.length > 0;
}
