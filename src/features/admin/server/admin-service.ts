import "server-only";
import { desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  activities,
  agents,
  projects,
  tasks,
  user as userTable,
} from "@/lib/db/schema";
import type {
  AdminOverview,
  AdminProjectRow,
  AdminUserRow,
} from "@/features/admin/types";

function toIso(value: Date | string | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    userCountRows,
    projectCountRows,
    agentCountRows,
    taskCountRows,
    doneCountRows,
    activeUserRows,
    userRows,
    projectRows,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(userTable),
    db.select({ count: sql<number>`count(*)::int` }).from(projects),
    db.select({ count: sql<number>`count(*)::int` }).from(agents),
    db.select({ count: sql<number>`count(*)::int` }).from(tasks),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(tasks)
      .where(eq(tasks.status, "done")),
    db
      .selectDistinct({ ownerId: projects.ownerId })
      .from(activities)
      .innerJoin(projects, eq(activities.projectId, projects.id))
      .where(gte(activities.createdAt, cutoff)),
    db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        role: userTable.role,
        createdAt: userTable.createdAt,
      })
      .from(userTable)
      .orderBy(desc(userTable.createdAt))
      .limit(100),
    db
      .select({
        id: projects.id,
        name: projects.name,
        ownerId: projects.ownerId,
        createdAt: projects.createdAt,
      })
      .from(projects)
      .orderBy(desc(projects.createdAt))
      .limit(100),
  ]);

  const projectIds = projectRows.map((project) => project.id);
  const ownerIds = userRows.map((user) => user.id);

  const [taskAggregateRows, agentAggregateRows, activityAggregateRows] =
    projectIds.length > 0
      ? await Promise.all([
          db
            .select({
              projectId: tasks.projectId,
              taskCount: sql<number>`count(*)::int`,
              doneCount: sql<number>`(count(*) filter (where ${tasks.status} = 'done'))::int`,
            })
            .from(tasks)
            .where(inArray(tasks.projectId, projectIds))
            .groupBy(tasks.projectId),
          db
            .select({
              projectId: agents.projectId,
              agentCount: sql<number>`count(*)::int`,
            })
            .from(agents)
            .where(inArray(agents.projectId, projectIds))
            .groupBy(agents.projectId),
          db
            .select({
              projectId: activities.projectId,
              activityCount7d: sql<number>`(count(*) filter (where ${activities.createdAt} >= ${cutoff.toISOString()}))::int`,
              lastActivityAt: sql<Date | null>`max(${activities.createdAt})`,
            })
            .from(activities)
            .where(inArray(activities.projectId, projectIds))
            .groupBy(activities.projectId),
        ])
      : [[], [], []];

  const projectStats = new Map<
    string,
    {
      taskCount: number;
      doneCount: number;
      agentCount: number;
      activityCount7d: number;
      lastActivityAt: Date | null;
    }
  >();

  for (const projectId of projectIds) {
    projectStats.set(projectId, {
      taskCount: 0,
      doneCount: 0,
      agentCount: 0,
      activityCount7d: 0,
      lastActivityAt: null,
    });
  }
  for (const row of taskAggregateRows) {
    const entry = projectStats.get(row.projectId);
    if (!entry) continue;
    entry.taskCount = Number(row.taskCount);
    entry.doneCount = Number(row.doneCount);
  }
  for (const row of agentAggregateRows) {
    const entry = projectStats.get(row.projectId);
    if (!entry) continue;
    entry.agentCount = Number(row.agentCount);
  }
  for (const row of activityAggregateRows) {
    const entry = projectStats.get(row.projectId);
    if (!entry) continue;
    entry.activityCount7d = Number(row.activityCount7d);
    entry.lastActivityAt = row.lastActivityAt
      ? new Date(row.lastActivityAt)
      : null;
  }

  const projectOwner = new Map(
    projectRows.map((project) => [project.id, project.ownerId]),
  );

  const userStats = new Map<
    string,
    {
      projectCount: number;
      taskCount: number;
      doneCount: number;
      agentCount: number;
      activityCount7d: number;
      lastActivityAt: Date | null;
    }
  >();
  for (const ownerId of ownerIds) {
    userStats.set(ownerId, {
      projectCount: 0,
      taskCount: 0,
      doneCount: 0,
      agentCount: 0,
      activityCount7d: 0,
      lastActivityAt: null,
    });
  }
  for (const project of projectRows) {
    const entry = userStats.get(project.ownerId);
    if (!entry) continue;
    const stats = projectStats.get(project.id);
    entry.projectCount += 1;
    entry.taskCount += stats?.taskCount ?? 0;
    entry.doneCount += stats?.doneCount ?? 0;
    entry.agentCount += stats?.agentCount ?? 0;
    entry.activityCount7d += stats?.activityCount7d ?? 0;
    if (
      stats?.lastActivityAt &&
      (!entry.lastActivityAt ||
        stats.lastActivityAt.getTime() > entry.lastActivityAt.getTime())
    ) {
      entry.lastActivityAt = stats.lastActivityAt;
    }
  }

  const users: AdminUserRow[] = userRows
    .map((row) => {
      const stats = userStats.get(row.id);
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        createdAt: row.createdAt.toISOString(),
        projectCount: stats?.projectCount ?? 0,
        taskCount: stats?.taskCount ?? 0,
        doneCount: stats?.doneCount ?? 0,
        agentCount: stats?.agentCount ?? 0,
        activityCount7d: stats?.activityCount7d ?? 0,
        lastActivityAt: toIso(stats?.lastActivityAt ?? null),
      };
    })
    .sort(
      (a, b) =>
        b.activityCount7d - a.activityCount7d ||
        b.taskCount - a.taskCount ||
        b.projectCount - a.projectCount,
    );

  const userName = new Map(
    userRows.map((user) => [user.id, { name: user.name, email: user.email }]),
  );

  const projectList: AdminProjectRow[] = projectRows.map((row) => {
    const stats = projectStats.get(row.id);
    const owner = userName.get(projectOwner.get(row.id) ?? "");
    return {
      id: row.id,
      name: row.name,
      ownerName: owner?.name ?? "unknown",
      ownerEmail: owner?.email ?? "",
      createdAt: row.createdAt.toISOString(),
      taskCount: stats?.taskCount ?? 0,
      doneCount: stats?.doneCount ?? 0,
      agentCount: stats?.agentCount ?? 0,
      lastActivityAt: toIso(stats?.lastActivityAt ?? null),
    };
  });

  return {
    totals: {
      users: Number(userCountRows[0]?.count ?? 0),
      projects: Number(projectCountRows[0]?.count ?? 0),
      agents: Number(agentCountRows[0]?.count ?? 0),
      tasks: Number(taskCountRows[0]?.count ?? 0),
      doneTasks: Number(doneCountRows[0]?.count ?? 0),
      activeUsers7d: activeUserRows.length,
    },
    users,
    projects: projectList,
  };
}
