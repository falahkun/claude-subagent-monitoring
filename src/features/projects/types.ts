export type BoardAgent = {
  id: string;
  name: string;
  provider: string;
  role: string;
  skin: string;
  deskIndex: number;
  status: "connecting" | "idle" | "working" | "offline";
  effectiveStatus: "idle" | "working" | "offline";
  currentTaskId: string | null;
  currentTaskTitle: string | null;
  lastSeenAt: string;
  createdAt: string;
  online: boolean;
};

export type BoardStep = {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "done" | "skipped";
  position: number;
  completedAt: string | null;
};

export type BoardTask = {
  id: string;
  title: string;
  description: string;
  status: "backlog" | "in_progress" | "blocked" | "review" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  progress: number;
  source: string;
  position: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  agent: {
    id: string;
    name: string;
    skin: string;
    provider: string;
    status: string;
  } | null;
  steps: BoardStep[];
};

export type BoardActivity = {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  agentName: string | null;
  agentSkin: string | null;
  taskId: string | null;
  metadata: Record<string, unknown>;
};

export type BoardConnection = {
  apiUrl: string;
  projectId: string;
  secretKey: string;
  mcpUrl: string;
  skillUrl: string;
};

export type BoardStats = {
  totalTasks: number;
  backlog: number;
  inProgress: number;
  review: number;
  done: number;
  completionRate: number;
  onlineAgents: number;
  totalAgents: number;
  stepsDone: number;
  totalSteps: number;
};

export type BoardData = {
  project: {
    id: string;
    name: string;
    description: string;
    accent: string;
    ownerId: string;
    onboardedAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
  viewer: { id: string; name: string; role: string };
  isOwner: boolean;
  agents: BoardAgent[];
  tasks: BoardTask[];
  activities: BoardActivity[];
  stats: BoardStats;
  connection: BoardConnection | null;
};

export type ProjectSummary = {
  id: string;
  name: string;
  description: string;
  accent: string;
  onboardedAt: string | null;
  createdAt: string;
  taskCount: number;
  doneCount: number;
  agentCount: number;
  onlineAgentCount: number;
  openTaskCount: number;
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
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    projectCount: number;
    taskCount: number;
    doneCount: number;
    agentCount: number;
    lastActivityAt: string | null;
  }>;
  projects: Array<{
    id: string;
    name: string;
    ownerName: string;
    ownerEmail: string;
    createdAt: string;
    taskCount: number;
    doneCount: number;
    agentCount: number;
    lastActivityAt: string | null;
  }>;
};
