import {
  getWeeklyPlans, getMonthlyPlans, getYearlyPlans, getPlanningTasks, getGoalOptions, getProjectOptions,
  getPeriodContext, toWeeklyPlanView, toMonthlyPlanView, toAnnualPlanView,
} from "@/features/planning/queries";
import { getTaskSummary } from "@/features/tasks/queries";
import { PERIODS, type PlanningPeriod } from "@/features/planning/types";
import { normalizeKey, periodLabel, periodRangeLabel, shiftKey } from "@/features/planning/period";
import { buildHistory } from "@/features/planning/history";
import { parseStringArray } from "@/features/planning/lists";
import { PlanningClient } from "@/features/planning/components/planning-client";
import { todayISO } from "@/lib/utils";

export const dynamic = "force-dynamic";

function parsePeriod(raw: string | string[] | undefined): PlanningPeriod {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return (PERIODS as readonly string[]).includes(v ?? "") ? (v as PlanningPeriod) : "weekly";
}

function first(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s ?? null;
}

/** Primeiro período sem planejamento a partir da chave atual (para "Novo planejamento"). */
function findNextUnplanned(period: PlanningPeriod, key: string, savedKeys: Set<string>): string {
  let cursor = key;
  for (let i = 0; i < 60; i++) {
    cursor = shiftKey(period, cursor, 1);
    if (!savedKeys.has(cursor)) return cursor;
  }
  return shiftKey(period, key, 1);
}

export default async function PlanningPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const period = parsePeriod(sp.period);
  const today = todayISO();
  const key = normalizeKey(period, first(sp.key), today);

  const [weeklyAll, monthlyAll, annualAll, tasks, goals, projects, summary, context] = await Promise.all([
    getWeeklyPlans(),
    getMonthlyPlans(),
    getYearlyPlans(),
    getPlanningTasks(),
    getGoalOptions(),
    getProjectOptions(),
    getTaskSummary(),
    getPeriodContext(period, key),
  ]);

  // ---------- view + histórico + vínculos por período ----------
  let linkedGoalIds: string[] = [];
  let linkedProjectIds: string[] = [];
  let hasPlan = false;

  const savedKeys = new Set<string>();

  if (period === "weekly") {
    const row = weeklyAll.find((w) => w.weekStart === key) ?? null;
    hasPlan = Boolean(row);
    weeklyAll.forEach((w) => savedKeys.add(w.weekStart));
    linkedGoalIds = row ? [...parseStringArray(row.goalIds), ...parsePriorityGoalIds(row.priorities)] : [];
    linkedProjectIds = row ? [...parseStringArray(row.projectIds), ...parsePriorityProjectIds(row.priorities)] : [];
    const weeklyView = toWeeklyPlanView(row, key);
    const history = buildHistory("weekly", key, weeklyAll.map((w) => ({ key: w.weekStart, updatedAt: w.updatedAt, preview: preview(w.mainObjective || w.goalsText || firstPriorityText(w.priorities) || w.wins) })), today);
    return render(period, key, today, { label: periodLabel(period, key), rangeLabel: periodRangeLabel(period, key), hasPlan, savedKeys, linkedGoalIds, linkedProjectIds, summary, context, tasks, goals, projects, history, weekly: weeklyView, monthly: null, annual: null });
  }

  if (period === "monthly") {
    const row = monthlyAll.find((m) => m.month === key) ?? null;
    hasPlan = Boolean(row);
    monthlyAll.forEach((m) => savedKeys.add(m.month));
    linkedGoalIds = row ? [...parseStringArray(row.goalIds), ...parsePriorityGoalIds(row.priorities)] : [];
    linkedProjectIds = row ? parsePriorityProjectIds(row.priorities) : [];
    const monthlyView = toMonthlyPlanView(row, key);
    const history = buildHistory("monthly", key, monthlyAll.map((m) => ({ key: m.month, updatedAt: m.updatedAt, preview: preview(m.objectives || firstPriorityText(m.priorities) || m.wins) })), today);
    return render(period, key, today, { label: periodLabel(period, key), rangeLabel: periodRangeLabel(period, key), hasPlan, savedKeys, linkedGoalIds, linkedProjectIds, summary, context, tasks, goals, projects, history, weekly: null, monthly: monthlyView, annual: null });
  }

  // annual
  const yearNum = Number(key);
  const row = annualAll.find((y) => y.year === yearNum) ?? null;
  hasPlan = Boolean(row);
  annualAll.forEach((y) => savedKeys.add(String(y.year)));
  const annualView = toAnnualPlanView(row, yearNum);
  linkedGoalIds = annualView.objectives.map((o) => o.goalId).filter((x): x is string => Boolean(x));
  const history = buildHistory("annual", key, annualAll.map((y) => ({ key: String(y.year), updatedAt: y.updatedAt, preview: preview(y.vision || y.keyResult || y.wins) })), today);
  return render(period, key, today, { label: periodLabel(period, key), rangeLabel: periodRangeLabel(period, key), hasPlan, savedKeys, linkedGoalIds, linkedProjectIds, summary, context, tasks, goals, projects, history, weekly: null, monthly: null, annual: annualView });
}

// ---------- helpers ----------

function preview(text: string | null | undefined): string | null {
  if (!text) return null;
  const t = text.replace(/\s+/g, " ").trim();
  return t.length ? t.slice(0, 120) : null;
}

function firstPriorityText(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = raw.trim();
  if (t.startsWith("[")) {
    try {
      const arr = JSON.parse(t);
      if (Array.isArray(arr) && arr[0]) return typeof arr[0] === "string" ? arr[0] : (arr[0].text ?? null);
    } catch { /* legado */ }
  }
  return t.split(/\r?\n/)[0]?.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim() || null;
}

function parsePriorityGoalIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw.trim());
    if (!Array.isArray(arr)) return [];
    return arr.map((x) => (x && typeof x.goalId === "string" ? x.goalId : null)).filter((x): x is string => Boolean(x));
  } catch { return []; }
}

function parsePriorityProjectIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw.trim());
    if (!Array.isArray(arr)) return [];
    return arr.map((x) => (x && typeof x.projectId === "string" ? x.projectId : null)).filter((x): x is string => Boolean(x));
  } catch { return []; }
}

function render(
  period: PlanningPeriod,
  key: string,
  today: string,
  data: {
    label: string; rangeLabel: string; hasPlan: boolean; savedKeys: Set<string>;
    linkedGoalIds: string[]; linkedProjectIds: string[];
    summary: Awaited<ReturnType<typeof getTaskSummary>>;
    context: Awaited<ReturnType<typeof getPeriodContext>>;
    tasks: Awaited<ReturnType<typeof getPlanningTasks>>;
    goals: Awaited<ReturnType<typeof getGoalOptions>>;
    projects: Awaited<ReturnType<typeof getProjectOptions>>;
    history: ReturnType<typeof buildHistory>;
    weekly: ReturnType<typeof toWeeklyPlanView> | null;
    monthly: ReturnType<typeof toMonthlyPlanView> | null;
    annual: ReturnType<typeof toAnnualPlanView> | null;
  },
) {
  return (
    <PlanningClient
      period={period}
      periodKey={key}
      today={today}
      label={data.label}
      rangeLabel={data.rangeLabel}
      hasPlan={data.hasPlan}
      prevKey={shiftKey(period, key, -1)}
      nextKey={shiftKey(period, key, 1)}
      newKey={findNextUnplanned(period, key, data.savedKeys)}
      summary={data.summary}
      weekly={data.weekly}
      monthly={data.monthly}
      annual={data.annual}
      tasks={data.tasks}
      goals={data.goals}
      projects={data.projects}
      context={data.context}
      history={data.history}
      linkedGoalIds={data.linkedGoalIds}
      linkedProjectIds={data.linkedProjectIds}
    />
  );
}
