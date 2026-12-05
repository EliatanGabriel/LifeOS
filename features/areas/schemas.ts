import { z } from "zod";
export const areaSchema = z.object({
  name: z.string().trim().min(1,"Informe o nome.").max(80),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/,"Cor inválida.").default("#64748b"),
  icon: z.string().trim().min(1).max(40).default("Circle"),
});
