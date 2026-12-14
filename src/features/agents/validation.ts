import { z } from "zod";
import { UuidSchema } from "@/features/tasks/validation";

export const AgentStatusSchema = z.enum([
  "connecting",
  "idle",
  "working",
  "offline",
]);

export const AgentConnectSchema = z.object({
  projectId: UuidSchema,
  name: z.string().trim().min(1).max(60),
  provider: z.string().trim().min(1).max(40).default("custom"),
  role: z.string().trim().min(1).max(40).default("engineer"),
  skin: z.string().trim().min(1).max(40).default("mocha"),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

export const AgentHeartbeatSchema = z.object({
  status: AgentStatusSchema.optional(),
  currentTaskId: UuidSchema.nullable().optional(),
});

export const AgentLogSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  taskId: UuidSchema.optional(),
  type: z.string().trim().max(40).optional().default("agent.log"),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

export const AgentDisconnectSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});

export const AgentFireSchema = z.object({
  agentId: UuidSchema.optional(),
  name: z.string().trim().min(1).max(60).optional(),
  reason: z.string().trim().max(200).optional(),
});

export type AgentConnectInput = z.infer<typeof AgentConnectSchema>;
export type AgentStatusInput = z.infer<typeof AgentStatusSchema>;
