import { db } from "@/db";
import { schema } from "@/db";
import { desc, eq, isNull } from "drizzle-orm";
import { todayISO } from "@/lib/utils";
import { getAreas } from "@/features/areas/queries";
import { isScheduled, isDoneOnDate, consistencyLastNDays } from "@/features/habits/utils";
import { getFinanceSummary } from "@/features/finance/queries";
import { getLatestWheel } from "@/features/planning/queries";
import { getFinanceStats } from "@/features/reports/queries";
import { getGoalLinks } from "@/features/finance/queries";
import { resolvePeriod } from "@/features/reports/period";
import { goalPriorityRank } from "@/features/goals/utils";
import { computeAutoScore, detectDimension, legacy10to100, smoothScore, clamp100, DEFAULT_WEIGHTS, type AutoDimension, type WheelMode, type WheelWeights, type AutoContext, type AutoScoreResult } from "./scoring";

const { wheelAreaSettings, wheelScoreHistory, goals, goalMilestones, projects, tasks, habits, habitLogs, financeGoalLinks } = schema;

export type WheelAreaSetting = { areaId: string; mode: WheelMode; dimension: string | null; manualScore100: number | null; weights: WheelWeights | null };
export type WheelAreaView = {
  areaId: string; areaName: string; color: string;
  mode: WheelMode; dimension: AutoDimension | null; autoCapable: boolean;
  manualScore100: number | null; auto: AutoScoreResult | null;
  score100: number; previousScore: number | null; delta: number | null; trend: "up" | "down" | "flat";
  reason: string; source: string; weights: WheelWeights;
};

function parseWeights(s: string | null): WheelWeights | null { if (!s) return null; try { const w = JSON.parse(s); return typeof w === "object" && w ? w : null; } catch { return null; } }

/** nota manual 0..100: wheel_area_settings.manualScore100 OU legada wheelScores(1..10)*10 (não altera dados). */
function manualScore100(areaId: string, setting: WheelAreaSetting | null, latestLegacy10: number | null): number | null {
  if (setting?.manualScore100 !== null && setting?.manualScore100 !== undefined) return clamp100(setting.manualScore100);
  if (latestLegacy10 !== null) return legacy10to100(latestLegacy10);
  return null;
}

async function getAutoContext(areaId: string, dimension: AutoDimension): Promise<AutoContext> {
  const today = todayISO();
  const areaGoals = db.select().from(goals).where(eq(goals.areaId, areaId)).all();
  const goalIds = new Set(areaGoals.map((g) => g.id));
  const areaProjects = db.select().from(projects).where(eq(projects.areaId, areaId)).all();
  const projGoalLinked = db.select().from(projects).all().filter((p) => p.goalId && goalIds.has(p.goalId));
  const allAreaProjects = [...areaProjects, ...projGoalLinked.filter((p) => !areaProjects.some((x) => x.id === p.id))];
  const projIds = new Set(allAreaProjects.map((p) => p.id));
  const areaTasks = db.select().from(tasks).where(isNull(tasks.deletedAt)).all().filter((t) => (t.areaId === areaId) || (t.goalId && goalIds.has(t.goalId)) || (t.projectId && projIds.has(t.projectId)));
  const areaHabits = db.select().from(habits).where(eq(habits.areaId, areaId)).all().filter((h) => h.status === "active");
  const allHabitLogs = db.select().from(habitLogs).all();

  // metas com peso por prioridade
  const weightedTotal = areaGoals.reduce((a, g) => a + (4 - goalPriorityRank(g.priority)), 0) || areaGoals.length;
  const weightedDone = areaGoals.filter((g) => g.status === "done").reduce((a, g) => a + (4 - goalPriorityRank(g.priority)), 0);
  const goalMs = areaGoals.length ? db.select().from(goalMilestones).all().filter((m) => goalIds.has(m.goalId)) : [];
  const sched = areaHabits.filter((h) => isScheduled(h, today));
  const schedDone = sched.filter((h) => isDoneOnDate(h, allHabitLogs.filter((l) => l.habitId === h.id), today)).length;
  const consistency = areaHabits.length ? Math.round(areaHabits.reduce((a, h) => a + consistencyLastNDays(h, allHabitLogs.filter((l) => l.habitId === h.id), 30), 0) / areaHabits.length) : 0;

  const ctx: AutoContext = {
    goals: {
      total: areaGoals.length, done: areaGoals.filter((g) => g.status === "done").length,
      avgProgress: areaGoals.length ? Math.round(areaGoals.reduce((a, g) => a + g.progressPercent, 0) / areaGoals.length) : 0,
      weightedDone: weightedTotal ? Math.round(weightedDone * (areaGoals.length / weightedTotal)) : 0, active: areaGoals.filter((g) => g.status === "active").length,
      dueSoon: 0, overdue: areaGoals.filter((g) => g.status === "active" && g.targetDate && g.targetDate < today && g.progressPercent < 100).length,
    },
    milestones: { total: goalMs.length, done: goalMs.filter((m) => m.doneAt).length },
    projects: { total: allAreaProjects.length, done: allAreaProjects.filter((p) => p.status === "done").length, active: allAreaProjects.filter((p) => p.status === "active").length },
    tasks: { total: areaTasks.length, done: areaTasks.filter((t) => t.status === "done").length },
    habits: { scheduled: sched.length, done: schedDone, habits: areaHabits.length, streak: 0 },
    consistency,
  };

  if (dimension === "finance") {
    const period = resolvePeriod("month");
    const [summary, finStats, goalLinks] = await Promise.all([getFinanceSummary(), getFinanceStats(period), getGoalLinks()]);
    const series = finStats.netWorthSeries ?? [];
    const prevNW = series.length >= 2 ? series[series.length - 2].value : null;
    const curNW = series.length ? series[series.length - 1].value : summary.netWorth;
    const netWorthDeltaPct = prevNW && prevNW !== 0 ? Math.round(((curNW - prevNW) / Math.abs(prevNW)) * 100) : null;
    const areaLinks = goalLinks.filter((l) => l.link.areaId === areaId || (l.link.goalId && goalIds.has(l.link.goalId)));
    const target = areaLinks.reduce((a, l) => a + l.link.targetCents, 0); const saved = areaLinks.reduce((a, l) => a + l.link.savedCents, 0);
    const areaFinGoals = areaGoals.filter((g) => g.metricType === "numeric"); // metas financeiras ligadas à área
    ctx.finance = {
      netWorthDeltaPct, result: finStats.balance ?? finStats.income - finStats.expense,
      budgetOk: finStats.budgetPlanned <= 0 ? true : finStats.budgetSpent <= finStats.budgetPlanned,
      goalCoveragePct: target ? clamp100((saved / target) * 100) : (areaFinGoals.length ? clamp100(areaFinGoals.reduce((a, g) => a + g.progressPercent, 0) / areaFinGoals.length) : null),
      organized: (finStats.budgetPlanned <= 0 || finStats.budgetSpent <= finStats.budgetPlanned) && summary.totalBalance >= 0,
    };
    void financeGoalLinks;
  }
  return ctx;
}

export async function getWheelSmartView(): Promise<WheelAreaView[]> {
  const areas = await getAreas();
  const settings = db.select().from(wheelAreaSettings).all();
  const history = db.select().from(wheelScoreHistory).all();
  const latestWheel = await getLatestWheel();

  const out: WheelAreaView[] = [];
  for (const area of areas) {
    const st = settings.find((s) => s.areaId === area.id) ?? null;
    const setting: WheelAreaSetting | null = st ? { areaId: st.areaId, mode: st.mode, dimension: st.dimension, manualScore100: st.manualScore100, weights: parseWeights(st.weights) } : null;
    const dimension = (setting?.dimension as AutoDimension | null) ?? detectDimension(area.name);
    const autoCapable = !!dimension;
    // padrão: dimensões com integração lógica em AUTO; subjetivas/sem dados em manual. Respeita wheel_area_settings existente (não sobrescreve).
    const mode: WheelMode = setting?.mode ?? (autoCapable ? "auto" : "manual");
    const weights = { ...(dimension ? DEFAULT_WEIGHTS[dimension] : {}), ...(setting?.weights ?? {}) } as WheelWeights;

    const latestLegacy10 = latestWheel?.scores.find((sc) => sc.areaId === area.id)?.score ?? null;
    const manual = manualScore100(area.id, setting, latestLegacy10);

    let auto: AutoScoreResult | null = null;
    if (dimension) { const ctx = await getAutoContext(area.id, dimension); auto = computeAutoScore(dimension, ctx, setting?.weights ?? undefined); }

    // histórico real para comparação
    const areaHist = history.filter((h) => h.areaId === area.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const previousScore = areaHist[0]?.score ?? null;

    let score100: number;
    if (mode === "auto" && dimension && auto?.hasData) {
      // modo automático: pontuação calculada com dados reais + suavização; NÃO sobrescreve avaliações manuais (salvas separadas); fallback honesto sem dado
      score100 = smoothScore(auto.score, previousScore ?? manual ?? null);
    } else if (mode === "auto" && dimension) {
      score100 = clamp100(manual ?? previousScore ?? 0); // sem dado real suficiente -> não inventa
    } else {
      score100 = clamp100(manual ?? previousScore ?? 0); // MODO MANUAL: preservado; auto NÃO sobrescreve nem entra
    }
    const delta = previousScore !== null ? score100 - previousScore : null;
    const trend = delta === null || delta === 0 ? "flat" : delta > 0 ? "up" : "down";

    const reason = mode === "auto" && auto?.hasData ? (auto.reasons[0] ?? "calculado com dados reais") : (mode === "auto" ? "sem dados suficientes" : (manual !== null ? "avaliação manual" : "sem dados suficientes"));

    out.push({
      areaId: area.id, areaName: area.name, color: area.color, mode, dimension, autoCapable,
      manualScore100: manual, auto, score100, previousScore, delta, trend, reason,
      source: JSON.stringify(auto?.components ?? []), weights,
    });
  }
  return out;
}

export async function getWheelScoreHistory(areaId: string, limit = 20) {
  return db.select().from(wheelScoreHistory).where(eq(wheelScoreHistory.areaId, areaId)).orderBy(desc(wheelScoreHistory.createdAt)).limit(limit).all();
}
