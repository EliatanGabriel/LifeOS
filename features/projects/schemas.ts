import { z } from "zod";
export const projectSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  status: z.enum(["active","paused","done","archived"]).default("active"),
  priority: z.enum(["low","medium","high","urgent"]).default("medium"),
  startDate: z.string().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
  categoryId: z.string().optional().or(z.literal("")),
  areaId: z.string().optional().or(z.literal("")),
  goalId: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(4000).optional().or(z.literal("")),
});
