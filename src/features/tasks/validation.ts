import { z } from "zod";

export const UuidSchema = z.string().uuid();
export const TaskStatusSchema = z.enum([
  "backlog",
  "in_progress",
  "blocked",
  "review",
  "done",
]);
export const TaskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const StepStatusSchema = z.enum([
  "pending",
  "in_progress",
  "done",
  "skipped",
]);

export const StepInputSchema = z.union([
  z.string().trim().min(1).max(200),
  z.object({
    title: z.string().trim().min(1).max(200),
    status: StepStatusSchema.optional(),
  }),
]);

export const TaskCreateSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(8000).optional().default(""),
  priority: TaskPrioritySchema.optional().default("medium"),
  status: TaskStatusSchema.optional().default("backlog"),
  steps: z.array(StepInputSchema).max(30).optional().default([]),
});

export const TaskUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().max(8000).optional(),
    status: TaskStatusSchema.optional(),
    priority: TaskPrioritySchema.optional(),
    progress: z.number().int().min(0).max(100).optional(),
    agentId: UuidSchema.nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "No fields to update",
  });

export const AgentTaskCreateSchema = TaskCreateSchema.extend({
  start: z.boolean().optional().default(false),
});

export const AgentTaskUpdateSchema = z
  .object({
    status: TaskStatusSchema.optional(),
    progress: z.number().int().min(0).max(100).optional(),
    note: z.string().trim().max(500).optional(),
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().max(8000).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "No fields to update",
  });

export const AgentStepUpdateSchema = z.object({
  status: StepStatusSchema,
});

export type TaskCreateInput = z.infer<typeof TaskCreateSchema>;
export type TaskUpdateInput = z.infer<typeof TaskUpdateSchema>;
export type AgentTaskCreateInput = z.infer<typeof AgentTaskCreateSchema>;
export type AgentTaskUpdateInput = z.infer<typeof AgentTaskUpdateSchema>;
