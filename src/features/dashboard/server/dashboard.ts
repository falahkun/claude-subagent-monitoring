import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { activities, agents, projects } from "@/lib/db/schema";
import { getProjectSummaries } from "@/features/projects/server/board";
import type { DashboardData } from "@/features/dashboard/types";

export async function getDashboardData(
  userId: string,
): Promise<DashboardData> {
  const projectList = await getProjectSummaries(userId);

  const recentRows = await db
    .select({
      id: activities.id,
      type: activities.type,
      message: activities.message,
      createdAt: activities.createdAt,
      projectId: activities.projectId,
      projectName: projects.name,
      agentName: agents.name,
      agentSkin: agents.skin,
    })
    .from(activities)
    .innerJoin(projects, eq(activities.projectId, projects.id))
    .leftJoin(agents, eq(activities.agentId, agents.id))
    .where(eq(projects.ownerId, userId))
    .orderBy(desc(activities.createdAt))
    .limit(18);

  const totals = projectList.reduce(
    (acc, project) => {
      acc.tasks += project.taskCount;
      acc.openTasks += project.openTaskCount;
      acc.doneTasks += project.doneCount;
      acc.agents += project.agentCount;
      acc.onlineAgents += project.onlineAgentCount;
      return acc;
    },
    {
      projects: projectList.length,
      tasks: 0,
      openTasks: 0,
      doneTasks: 0,
      agents: 0,
      onlineAgents: 0,
    },
  );

  return {
    projects: projectList,
    totals,
    recentActivities: recentRows.map((row) => ({
        id: row.id,
        type: row.type,
        message: row.message,
        createdAt: row.createdAt.toISOString(),
        projectId: row.projectId,
        projectName: row.projectName,
        agentName: row.agentName,
        agentSkin: row.agentSkin,
      })),
  };
}
