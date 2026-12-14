import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  agents,
  projects,
  type Agent,
  type Project,
  type User,
} from "@/lib/db/schema";
import { getSessionUser, isAdmin } from "@/lib/session";
import { hashApiKey, verifyApiKey } from "@/lib/security/api-keys";
import { rateLimit, rateLimitKey } from "@/lib/security/rate-limit";
import { ApiError } from "@/lib/http";

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) {
    throw new ApiError(401, "UNAUTHENTICATED", "Please sign in to continue.");
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!isAdmin(user)) {
    throw new ApiError(403, "FORBIDDEN", "Admin access required.");
  }
  return user;
}

export type ProjectAccess = {
  user: User;
  project: Project;
  isOwner: boolean;
};

export async function requireProjectAccess(
  projectId: string,
  options: { write?: boolean } = {},
): Promise<ProjectAccess> {
  const user = await requireUser();
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });
  if (!project) {
    throw new ApiError(404, "NOT_FOUND", "Project not found.");
  }
  const owner = project.ownerId === user.id;
  if (!owner && !isAdmin(user)) {
    // Return 404, not 403, to avoid leaking project existence across tenants.
    throw new ApiError(404, "NOT_FOUND", "Project not found.");
  }
  if (options.write && !owner) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Admins have read-only access to customer projects.",
    );
  }
  return { user, project, isOwner: owner };
}

export type AgentAuthContext = {
  project: Project;
  agent: Agent;
};

function extractApiKey(request: Request): string {
  const authorization = request.headers.get("authorization");
  const headerKey = request.headers.get("x-api-key");
  return (
    (authorization?.toLowerCase().startsWith("bearer ")
      ? authorization.slice(7).trim()
      : undefined) ??
    headerKey?.trim() ??
    ""
  );
}

export async function requireProjectApiKey(
  request: Request,
  projectId: string,
): Promise<Project> {
  const apiKey = extractApiKey(request);
  if (!projectId || !apiKey) {
    throw new ApiError(
      401,
      "MISSING_AGENT_CREDENTIALS",
      "Provide projectId and an X-API-Key or Bearer API key.",
    );
  }

  const limiter = rateLimit(
    rateLimitKey("agent-auth", hashApiKey(apiKey).slice(0, 24)),
    600,
    60_000,
  );
  if (!limiter.allowed) {
    throw new ApiError(429, "RATE_LIMITED", "Agent rate limit exceeded.");
  }

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });
  if (!project || !verifyApiKey(apiKey, project.secretKeyHash)) {
    throw new ApiError(401, "INVALID_AGENT_CREDENTIALS", "Invalid API key.");
  }
  return project;
}

export async function authenticateAgent(
  request: Request,
  options: { requireAgent?: boolean } = { requireAgent: true },
): Promise<AgentAuthContext> {
  const projectId = request.headers.get("x-project-id")?.trim();
  if (!projectId) {
    throw new ApiError(
      401,
      "MISSING_AGENT_CREDENTIALS",
      "Provide X-Project-Id and a Bearer API key.",
    );
  }
  const project = await requireProjectApiKey(request, projectId);

  const agentId = request.headers.get("x-agent-id")?.trim();
  let agent: Agent | undefined;
  if (agentId) {
    agent = await db.query.agents.findFirst({
      where: eq(agents.id, agentId),
    });
    if (!agent || agent.projectId !== project.id) {
      throw new ApiError(403, "AGENT_SCOPE_MISMATCH", "Agent is not in project.");
    }
  }

  if (options.requireAgent !== false && !agent) {
    throw new ApiError(
      401,
      "AGENT_NOT_INITIALIZED",
      "Call /api/agent/connect first and send X-Agent-Id.",
    );
  }

  if (agent && Date.now() - agent.lastSeenAt.getTime() > 15_000) {
    const now = new Date();
    await db
      .update(agents)
      .set({ lastSeenAt: now })
      .where(eq(agents.id, agent.id));
    agent.lastSeenAt = now;
  }

  return { project, agent: agent as Agent };
}

export function assertUuidParam(value: string, name = "id"): string {
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(value)) {
    throw new ApiError(400, "INVALID_ID", `${name} must be a valid UUID.`);
  }
  return value;
}
