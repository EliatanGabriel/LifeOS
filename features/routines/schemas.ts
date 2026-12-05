import { z } from "zod";
export const routineSchema = z.object({
  name: z.string().trim().min(1,"Informe o nome.").max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  period: z.enum(["morning","afternoon","night","study","work","weekend","custom"]).default("custom"),
  isActive: z.coerce.boolean().default(true),
});
export const routineItemSchema = z.object({
  routineId: z.string().min(1),
  title: z.string().trim().min(1,"Informe a atividade.").max(160),
  durationMinutes: z.coerce.number().int().min(0).max(600).optional().or(z.literal("")),
  timeOfDay: z.string().optional().or(z.literal("")),
  habitId: z.string().optional().or(z.literal("")),
});
