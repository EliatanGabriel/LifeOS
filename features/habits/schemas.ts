import { z } from "zod";
export const habitSchema = z.object({
  name: z.string().trim().min(1,"Informe o nome.").max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  frequencyType: z.enum(["daily","specific_days","times_per_week","times_per_month"]).default("daily"),
  daysOfWeek: z.string().optional().or(z.literal("")), // csv
  timesPerPeriod: z.coerce.number().int().min(1).max(31).default(1),
  timeOfDay: z.string().optional().or(z.literal("")),
  startDate: z.string().optional().or(z.literal("")),
  categoryId: z.string().optional().or(z.literal("")),
  areaId: z.string().optional().or(z.literal("")),
  goalId: z.string().optional().or(z.literal("")),
  consistencyTarget: z.coerce.number().int().min(1).max(100).default(80),
  status: z.enum(["active","paused","archived"]).default("active"),
});
