import { z } from "zod";
export const goalSchema = z.object({
  title: z.string().trim().min(1,"Informe o título.").max(160),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  motivation: z.string().trim().max(2000).optional().or(z.literal("")),
  horizon: z.enum(["short","medium","long"]).default("short"),
  areaId: z.string().optional().or(z.literal("")),
  priority: z.enum(["low","medium","high","urgent"]).default("medium"),
  status: z.enum(["active","paused","done","archived"]).default("active"),
  startDate: z.string().optional().or(z.literal("")),
  targetDate: z.string().optional().or(z.literal("")),
  metricType: z.enum(["boolean","numeric"]).default("boolean"),
  unit: z.string().trim().max(30).optional().or(z.literal("")),
  startValue: z.coerce.number().default(0),
  targetValue: z.coerce.number().default(100),
  currentValue: z.coerce.number().default(0),
});
export const milestoneSchema = z.object({
  goalId: z.string().min(1),
  title: z.string().trim().min(1,"Informe o marco.").max(160),
  dueDate: z.string().optional().or(z.literal("")),
});
