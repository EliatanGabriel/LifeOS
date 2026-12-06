import { todayISO } from "@/lib/utils";

export type GoalLike = {
  status: string;
  priority: string;
  progressPercent: number;
  metricType: string;
  startValue: number;
  targetValue: number;
  currentValue: number;
  targetDate: string | null;
  unit: string | null;
};

const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
export function goalPriorityRank(p: string) { return PRIORITY_RANK[p] ?? 2; }

/** meta ativa com prazo já passado e não concluída */
export function isGoalOverdue(g: GoalLike, today = todayISO()): boolean {
  return g.status === "active" && !!g.targetDate && g.targetDate < today && g.progressPercent < 100;
}

/** dias até o prazo (negativo = atrasado); null sem prazo */
export function daysUntilDue(g: GoalLike, today = todayISO()): number | null {
  if (!g.targetDate) return null;
  const a = new Date(today + "T00:00:00").getTime();
  const b = new Date(g.targetDate + "T00:00:00").getTime();
  return Math.round((b - a) / 86400000);
}

export function isGoalDueSoon(g: GoalLike, withinDays = 7, today = todayISO()): boolean {
  if (g.status !== "active" || g.progressPercent >= 100) return false;
  const d = daysUntilDue(g, today);
  return d !== null && d >= 0 && d <= withinDays;
}

/** quanto falta para alcançar a meta */
export function goalRemaining(g: GoalLike): { numeric: number | null; percent: number; label: string } {
  if (g.status === "done" || g.progressPercent >= 100) return { numeric: 0, percent: 0, label: "Concluída" };
  if (g.metricType === "completion") return { numeric: null, percent: 100, label: "Pendente" };
  if (g.metricType === "numeric") {
    const rem = Math.max(0, g.targetValue - g.currentValue);
    const rounded = Math.round(rem * 100) / 100;
    return { numeric: rounded, percent: 100 - g.progressPercent, label: `Faltam ${rounded}${g.unit ? ` ${g.unit}` : ""}` };
  }
  const percent = Math.max(0, 100 - g.progressPercent);
  return { numeric: null, percent, label: `Faltam ${percent}%` };
}

/** meta ativa sem progresso recente (sem update há `days` dias) */
export function isGoalStalled(g: GoalLike, lastUpdateAt: string | null, days = 14, today = todayISO()): boolean {
  if (g.status !== "active" || g.progressPercent >= 100) return false;
  if (!lastUpdateAt) return true;
  const cutoff = new Date(today + "T00:00:00"); cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}`;
  return lastUpdateAt.slice(0, 10) < cutoffStr;
}

export const GOAL_STATUS_LABEL: Record<string, string> = { active: "Ativa", paused: "Pausada", done: "Concluída", archived: "Arquivada" };
export const GOAL_PRIORITY_LABEL: Record<string, string> = { urgent: "Urgente", high: "Alta", medium: "Média", low: "Baixa" };
export const HORIZON_LABEL: Record<string, string> = { short: "Curto prazo", medium: "Médio prazo", long: "Longo prazo" };
