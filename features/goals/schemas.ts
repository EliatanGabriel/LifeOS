import { z } from "zod";

const optionalText = z.string().trim().max(2000).optional().or(z.literal(""));

// Campos gerais da meta. `horizon` NÃO é solicitado; coluna `horizon` preservada no banco.
// NOTA: "Progresso atual (%)" removido da criação; progresso inicial automático por tipo.
const goalShape = {
  title: z.string().trim().min(1, "Informe o título.").max(160),
  description: optionalText,
  motivation: optionalText,
  areaId: z.string().optional().or(z.literal("")),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  startDate: z.string().optional().or(z.literal("")),
  targetDate: z.string().optional().or(z.literal("")),
  // tipo de meta (valor armazenado): completion | numeric | boolean(=progresso %)
  metricType: z.enum(["completion", "numeric", "boolean"]),
  // status (não é campo de criação; usado em edição/controles; preservado se não enviado)
  status: z.enum(["active", "paused", "done", "archived"]),
  // campos específicos do tipo mensurável
  unit: z.string().trim().max(30).optional().or(z.literal("")),
  startValue: z.coerce.number(),
  targetValue: z.coerce.number(),
  currentValue: z.coerce.number(),
};

/** Criação: padrões aplicados; horizonte e progresso inicial automáticos. */
export const goalSchema = z.object({
  ...goalShape,
  priority: goalShape.priority.default("medium"),
  metricType: goalShape.metricType.default("boolean"),
  status: goalShape.status.default("active"),
  startValue: goalShape.startValue.default(0),
  targetValue: goalShape.targetValue.default(100),
  currentValue: goalShape.currentValue.default(0),
});

/** Edição/atualização parcial: só campos enviados são alterados; nada é resetado. */
export const updateGoalSchema = z.object(goalShape).partial();

export const milestoneSchema = z.object({
  goalId: z.string().min(1),
  title: z.string().trim().min(1, "Informe o marco.").max(160),
  dueDate: z.string().optional().or(z.literal("")),
});

/** Atualização de valor atual (meta mensurável). */
export const goalValueUpdateSchema = z.object({
  goalId: z.string().min(1),
  currentValue: z.coerce.number(),
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

/** Atualização de progresso percentual (meta de progresso). */
export const goalProgressUpdateSchema = z.object({
  goalId: z.string().min(1),
  progressPercent: z.coerce.number(),
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

/** Concluir / reabrir (meta de conclusão). */
export const goalCompletionSchema = z.object({
  goalId: z.string().min(1),
  completed: z.boolean(),
});
