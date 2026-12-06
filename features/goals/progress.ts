// Regras de progresso das metas (puras, testáveis). Fonte única de verdade.
// Não duplicar esta lógica em actions/components.

/** Valores armazenados em `goals.metric_type`. */
export type StoredMetricType = "completion" | "numeric" | "boolean" | string;

/** Tipos de meta (linguagem do produto). */
export type GoalType = "completion" | "numeric" | "progress";

export const GOAL_TYPES = ["completion", "numeric", "progress"] as const;

export const GOAL_TYPE_META: Record<GoalType, { stored: "completion" | "numeric" | "boolean"; label: string; description: string; examples: string[] }> = {
  completion: {
    stored: "completion",
    label: "Conclusão (Sim/Não)",
    description: "Objetivos que só precisam ser concluídos. Começa em 0%, conclui em 100%.",
    examples: ["Tirar minha CNH", "Comprar um notebook", "Conseguir um emprego", "Criar minha empresa"],
  },
  numeric: {
    stored: "numeric",
    label: "Mensurável (Valor)",
    description: "Objetivos com um valor numérico a alcançar. Progresso calculado automaticamente.",
    examples: ["Economizar R$ 10.000", "Ler 20 livros", "Estudar 500 horas", "Conquistar 100 clientes"],
  },
  progress: {
    stored: "boolean", // compatível com metas "boolean" já salvas (progresso manual %)
    label: "Progresso (%)",
    description: "Objetivos acompanhados por evolução percentual. Atualize de 0% a 100%.",
    examples: ["Desenvolver um software", "Aprender programação", "Preparar-se para um concurso", "Reformar uma casa"],
  },
};

/** mapeia `metricType` armazenado → tipo do produto. Registros antigos preservados. */
export function goalTypeOf(metricType: StoredMetricType | null | undefined): GoalType {
  if (metricType === "numeric") return "numeric";
  if (metricType === "completion") return "completion";
  return "progress"; // "boolean" (legado manual %) e qualquer outro → progresso %
}

/** valor `metric_type` a gravar no banco para cada tipo. */
export function storedMetricType(type: GoalType): "completion" | "numeric" | "boolean" {
  return GOAL_TYPE_META[type].stored;
}

export const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  completion: GOAL_TYPE_META.completion.label,
  numeric: GOAL_TYPE_META.numeric.label,
  progress: GOAL_TYPE_META.progress.label,
};

export const clampPercent = (n: number): number => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));

export type ProgressInput = {
  metricType: StoredMetricType;
  startValue: number;
  targetValue: number;
  currentValue: number;
  status: string;
};

/**
 * Progresso 0..100 (nunca ultrapassa 100, nunca negativo).
 *
 * - Conclusão: 100 se status='done', senão 0. Sem valores.
 * - Mensurável: (atual - inicial) / (desejado - inicial) × 100 quando há valor inicial aplicável;
 *   senão (atual / desejado) × 100. Considera valor inicial. Clampado.
 * - Progresso %: atual (0..100) manual. status='done' força 100.
 * - status='done' sempre resulta em 100.
 */
export function computeGoalProgress(input: ProgressInput): number {
  const { metricType, startValue, targetValue, currentValue, status } = input;
  if (status === "done") return 100;
  const type = goalTypeOf(metricType);
  if (type === "completion") return 0; // pendente
  if (type === "numeric") {
    const range = targetValue - startValue;
    if (range === 0) return currentValue >= targetValue ? 100 : 0;
    return clampPercent(((currentValue - startValue) / range) * 100);
  }
  return clampPercent(currentValue); // progresso manual %
}

// alias retrocompatível com nome antigo em actions
export const calcProgress = (metricType: string, start: number, target: number, current: number, status: string): number =>
  computeGoalProgress({ metricType, startValue: start, targetValue: target, currentValue: current, status });

/** valores iniciais por tipo para criação. Progresso inicial automático. */
export function initialProgressValues(type: GoalType, input: { startValue?: number; targetValue?: number; currentValue?: number }): { startValue: number; targetValue: number; currentValue: number; progressPercent: number; unit?: string | null } {
  if (type === "completion") return { startValue: 0, targetValue: 100, currentValue: 0, progressPercent: 0 };
  if (type === "progress") return { startValue: 0, targetValue: 100, currentValue: 0, progressPercent: 0 };
  // mensurável
  const startValue = Number.isFinite(input.startValue) ? Number(input.startValue) : 0;
  const targetValue = Number.isFinite(input.targetValue) ? Number(input.targetValue) : 100;
  const currentValue = Number.isFinite(input.currentValue) ? Number(input.currentValue) : startValue;
  const progressPercent = computeGoalProgress({ metricType: "numeric", startValue, targetValue, currentValue, status: "active" });
  return { startValue, targetValue, currentValue, progressPercent };
}
