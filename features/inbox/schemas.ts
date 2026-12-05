import { z } from "zod";
export const inboxSchema = z.object({
  content: z.string().trim().min(1, "Escreva algo.").max(500),
  type: z.enum(["idea","task","note","reminder"]).default("idea"),
});
