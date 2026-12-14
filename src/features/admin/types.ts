export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  projectCount: number;
  taskCount: number;
  doneCount: number;
  agentCount: number;
  activityCount7d: number;
  lastActivityAt: string | null;
};

export type AdminProjectRow = {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  createdAt: string;
  taskCount: number;
  doneCount: number;
  agentCount: number;
  lastActivityAt: string | null;
};

export type AdminOverview = {
  totals: {
    users: number;
    projects: number;
    agents: number;
    tasks: number;
    doneTasks: number;
    activeUsers7d: number;
  };
  users: AdminUserRow[];
  projects: AdminProjectRow[];
};

export type { ProjectSummary } from "@/features/projects/types";
