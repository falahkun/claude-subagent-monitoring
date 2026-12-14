import type { AdminOverview, ProjectSummary } from "@/features/projects/types";

export type DashboardActivity = {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  projectId: string;
  projectName: string;
  agentName: string | null;
  agentSkin: string | null;
};

export type DashboardData = {
  projects: ProjectSummary[];
  totals: {
    projects: number;
    tasks: number;
    openTasks: number;
    doneTasks: number;
    agents: number;
    onlineAgents: number;
  };
  recentActivities: DashboardActivity[];
};

export type { AdminOverview };
