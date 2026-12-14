import { z } from "zod";

export const PromoteAdminSchema = z.object({
  email: z.email().max(200),
});

export const AdminQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
