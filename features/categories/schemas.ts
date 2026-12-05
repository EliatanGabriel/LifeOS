import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(60, "Nome muito longo."),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.").default("#64748b"),
  icon: z.string().trim().min(1).max(40).default("Tag"),
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

export type CategoryInput = z.infer<typeof categorySchema>;
