export const endpoints = {
  dashboard: "/api/dashboard",
  projects: "/api/projects",
  project: (projectId: string) => `/api/projects/${projectId}`,
  projectAgent: (projectId: string, agentId: string) =>
    `/api/projects/${projectId}/agents/${agentId}`,
  board: (projectId: string) => `/api/projects/${projectId}/board`,
  projectTasks: (projectId: string) => `/api/projects/${projectId}/tasks`,
  projectTask: (projectId: string, taskId: string) =>
    `/api/projects/${projectId}/tasks/${taskId}`,
  rotateKey: (projectId: string) =>
    `/api/projects/${projectId}/rotate-key`,
  realtimeToken: (projectId: string) =>
    `/api/projects/${projectId}/realtime-token`,
  adminOverview: "/api/admin/overview",
  health: "/api/health",
} as const;
