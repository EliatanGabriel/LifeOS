import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "doing", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const taskRecurrenceSchema = z.enum(["none", "daily", "weekly", "monthly", "custom"]);

// número inteiro opcional a partir de string (FormData); "" → undefined
const optionalInt = z
  .preprocess((v) => (v === "" || v === null || v === undefined ? undefined : v), z.coerce.number().int().optional())
  .transform((v) => (v === undefined || Number.isNaN(v) ? undefined : v));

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
  recurrenceIntervalDays: optionalInt,
  estimateMinutes: optionalInt,
  reminderAt: z.string().optional().or(z.literal("")),
});

export type TaskInput = z.infer<typeof taskSchema>;

export const subitemSchema = z.object({
  taskId: z.string().min(1),
  title: z.string().trim().min(1, "Informe o item.").max(160),
});

export const subitemUpdateSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, "Informe o item.").max(160),
});
