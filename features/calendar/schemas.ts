import { z } from "zod";
export const eventSchema = z.object({
  title: z.string().trim().min(1,"Informe o título.").max(160),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  date: z.string().min(1,"Informe a data."),
  startTime: z.string().optional().or(z.literal("")),
  endTime: z.string().optional().or(z.literal("")),
  categoryId: z.string().optional().or(z.literal("")),
});
