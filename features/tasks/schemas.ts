import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "doing", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const taskRecurrenceSchema = z.enum(["none", "daily", "weekly", "monthly"]);

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Informe um título.").max(160, "Título muito longo."),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  status: taskStatusSchema.default("todo"),
  priority: taskPrioritySchema.default("medium"),
  dueDate: z.string().optional().or(z.literal("")),
  dueTime: z.string().optional().or(z.literal("")),
  categoryId: z.string().optional().or(z.literal("")),
  projectId: z.string().optional().or(z.literal("")),
  goalId: z.string().optional().or(z.literal("")),
  areaId: z.string().optional().or(z.literal("")),
  recurrence: taskRecurrenceSchema.default("none"),
  reminderAt: z.string().optional().or(z.literal("")),
});

export type TaskInput = z.infer<typeof taskSchema>;

export const subitemSchema = z.object({
  taskId: z.string().min(1),
  title: z.string().trim().min(1, "Informe o item.").max(160),
});
