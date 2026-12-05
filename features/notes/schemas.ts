import { z } from "zod";

export const noteSchema = z.object({
  title: z.string().trim().max(200).default(""),
  content: z.string().max(500_000).optional(),
  folderId: z.string().optional().nullable(),
  color: z.string().max(20).optional().nullable(),
});

export const folderSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório.").max(120),
  parentId: z.string().optional().nullable(),
});

export const NOTE_COLORS = ["#64748b", "#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6"] as const;
