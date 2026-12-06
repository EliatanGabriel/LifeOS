import { z } from "zod";

// Campos de texto opcionais: ausência = não alterar; string vazia = limpar.
const optionalText = z.string().optional().or(z.literal(""));
const optionalJson = z.string().optional().or(z.literal("")); // JSON serializado

export const priorityItemSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  done: z.boolean().default(false),
  taskId: z.string().nullable().optional(),
  goalId: z.string().nullable().optional(),
  projectId: z.string().nullable().optional(),
});

export const objectiveItemSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  done: z.boolean().default(false),
  category: z.enum(["personal", "professional", "financial", "academic", "other"]).default("other"),
  goalId: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
});

export const milestoneItemSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  date: z.string().nullable().optional(),
  done: z.boolean().default(false),
  note: z.string().nullable().optional(),
});

export const weeklyPlanSchema = z.object({
  weekStart: z.string().min(1),
  // legado
  priorities: optionalText,
  goalsText: optionalText,
  wins: optionalText,
  pending: optionalText,
  lessons: optionalText,
  // foco da semana
  mainObjective: optionalText,
  desiredResult: optionalText,
  goalIds: optionalJson,
  projectIds: optionalJson,
  // revisão da semana
  reviewReflection: optionalText,
  // próxima semana
  nextWeekContinue: optionalText,
  nextWeekReorganize: optionalText,
  nextWeekPriorities: optionalText,
});

export const monthlyPlanSchema = z.object({
  month: z.string().min(1),
  objectives: optionalText,
  priorities: optionalText,
  wins: optionalText,
  review: optionalText,
  goalIds: optionalJson,
  whatWorked: optionalText,
  whatToImprove: optionalText,
});

export const yearlyPlanSchema = z.object({
  year: z.coerce.number().int(),
  vision: optionalText,
  whatToBuild: optionalText,
  keyResult: optionalText,
  priorities: optionalText, // legado; UI nova grava em `objectives`
  wins: optionalText,
  review: optionalText,
  objectives: optionalJson,
  milestones: optionalJson,
  difficulties: optionalText,
  lessons: optionalText,
});

export const wheelSchema = z.object({ date: z.string().min(1), notes: z.string().optional().or(z.literal("")), scores: z.string().min(2) }); // scores = JSON
