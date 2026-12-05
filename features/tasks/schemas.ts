import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "doing", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Informe um título.").max(160, "Título muito longo."),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  priority: taskPrioritySchema.default("medium"),
  dueDate: z.string().optional().or(z.literal("")),
  areaId: z.string().optional().or(z.literal("")),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
