import { and, asc, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  weeklyPlans, monthlyPlans, yearlyPlans, wheelAssessments, wheelScores,
  tasks, goals, projects,
  habits, habitLogs, financeTransactions,
} from "@/db/schema";
import { todayISO } from "@/lib/utils";
import { getEvents } from "@/features/calendar/queries";
import { getFinanceSummary } from "@/features/finance/queries";
import { parsePriorityList, parseObjectiveList, parseMilestoneList, parseStringArray } from "./lists";
import { periodRange, type PlanningPeriod } from "./period";
import type {
  AnnualPlanView, CalendarEventLite, GoalOption, MonthlyPlanView,
  PeriodContextData, ProjectOption, TaskOption, WeeklyPlanView,
} from "./types";

// ---------- planejamentos ----------

export async function getWeeklyPlans() { return db.select().from(weeklyPlans).orderBy(desc(weeklyPlans.weekStart)).all(); }
export async function getMonthlyPlans() { return db.select().from(monthlyPlans).orderBy(desc(monthlyPlans.month)).all(); }
export async function getYearlyPlans() { return db.select().from(yearlyPlans).orderBy(desc(yearlyPlans.year)).all(); }

export async function getWeeklyPlan(weekStart: string) {
  return db.select().from(weeklyPlans).where(eq(weeklyPlans.weekStart, weekStart)).get() ?? null;
}
export async function getMonthlyPlan(month: string) {
  return db.select().from(monthlyPlans).where(eq(monthlyPlans.month, month)).get() ?? null;
}
export async function getYearlyPlan(year: number) {
  return db.select().from(yearlyPlans).where(eq(yearlyPlans.year, year)).get() ?? null;
}

// Roda da Vida (mantido intacto)
export async function getWheelAssessments() { return db.select().from(wheelAssessments).orderBy(desc(wheelAssessments.date), desc(wheelAssessments.createdAt)).all(); }
export async function getWheelScores(assessmentId: string) { return db.select().from(wheelScores).where(eq(wheelScores.assessmentId, assessmentId)).all(); }
export async function getLatestWheel() {
  const a = db.select().from(wheelAssessments).orderBy(desc(wheelAssessments.date), desc(wheelAssessments.createdAt)).get();
  if (!a) return null;
  const scores = getWheelScores(a.id);
  return { assessment: a, scores: await scores };
}

// ---------- normalização para UI ----------

type WeeklyRow = typeof weeklyPlans.$inferSelect;
type MonthlyRow = typeof monthlyPlans.$inferSelect;
type YearlyRow = typeof yearlyPlans.$inferSelect;

export function toWeeklyPlanView(row: WeeklyRow | null, weekStart: string): WeeklyPlanView {
  return {
    id: row?.id ?? null,
    weekStart,
    mainObjective: row?.mainObjective ?? "",
    desiredResult: row?.desiredResult ?? "",
    goalsText: row?.goalsText ?? "",
    goalIds: parseStringArray(row?.goalIds),
    projectIds: parseStringArray(row?.projectIds),
    priorities: parsePriorityList(row?.priorities),
    wins: row?.wins ?? "",
    pending: row?.pending ?? "",
    lessons: row?.lessons ?? "",
    reviewReflection: row?.reviewReflection ?? "",
    nextWeekContinue: row?.nextWeekContinue ?? "",
    nextWeekReorganize: row?.nextWeekReorganize ?? "",
    nextWeekPriorities: row?.nextWeekPriorities ?? "",
    createdAt: row?.createdAt ?? null,
    updatedAt: row?.updatedAt ?? null,
  };
}

export function toMonthlyPlanView(row: MonthlyRow | null, month: string): MonthlyPlanView {
  return {
    id: row?.id ?? null,
    month,
    objectives: row?.objectives ?? "",
    goalIds: parseStringArray(row?.goalIds),
    priorities: parsePriorityList(row?.priorities),
    wins: row?.wins ?? "",
    review: row?.review ?? "",
    whatWorked: row?.whatWorked ?? "",
    whatToImprove: row?.whatToImprove ?? "",
    createdAt: row?.createdAt ?? null,
    updatedAt: row?.updatedAt ?? null,
  };
}

export function toAnnualPlanView(row: YearlyRow | null, year: number): AnnualPlanView {
  return {
    id: row?.id ?? null,
    year,
    vision: row?.vision ?? "",
    whatToBuild: row?.whatToBuild ?? "",
    keyResult: row?.keyResult ?? "",
    objectives: parseObjectiveList(row?.objectives, row?.priorities),
    milestones: parseMilestoneList(row?.milestones),
    wins: row?.wins ?? "",
    difficulties: row?.difficulties ?? "",
    lessons: row?.lessons ?? "",
    review: row?.review ?? "",
    legacyPriorities: row?.priorities ?? null,
    createdAt: row?.createdAt ?? null,
    updatedAt: row?.updatedAt ?? null,
  };
}

// ---------- integração com outros módulos (dados reais, somente leitura) ----------

export async function getPlanningTasks(): Promise<TaskOption[]> {
  const rows = db.select({
    id: tasks.id, title: tasks.title, status: tasks.status, dueDate: tasks.dueDate,
    priority: tasks.priority, goalId: tasks.goalId, projectId: tasks.projectId,
  }).from(tasks).where(isNull(tasks.deletedAt)).orderBy(asc(tasks.title)).all();
  return rows;
}

export async function getGoalOptions(): Promise<GoalOption[]> {
  return db.select({
    id: goals.id, title: goals.title, status: goals.status, horizon: goals.horizon,
    progressPercent: goals.progressPercent, targetDate: goals.targetDate,
  }).from(goals).orderBy(asc(goals.title)).all();
}

export async function getProjectOptions(): Promise<ProjectOption[]> {
  return db.select({
    id: projects.id, name: projects.name, status: projects.status, dueDate: projects.dueDate, goalId: projects.goalId,
  }).from(projects).orderBy(asc(projects.name)).all();
}

/** Compromissos do calendário (todos) — filtramos por período no chamador. */
export async function getAllCalendarEvents(): Promise<CalendarEventLite[]> {
  const events = await getEvents();
  return events.map((e) => ({
    id: e.event.id, title: e.event.title, date: e.event.date,
    startTime: e.event.startTime, endTime: e.event.endTime, categoryName: e.categoryName,
  }));
}

export async function getPeriodContext(period: PlanningPeriod, key: string): Promise<PeriodContextData> {
  const { start, end } = periodRange(period, key);
  const today = todayISO();

  // calendário
  const allEvents = await getAllCalendarEvents();
  const events = allEvents
    .filter((e) => e.date >= start && e.date <= end)
    .sort((a, b) => (a.date === b.date ? (a.startTime ?? "").localeCompare(b.startTime ?? "") : a.date.localeCompare(b.date)));

  // tarefas no período (por prazo ou conclusão)
  const taskRows = db.select({
    id: tasks.id, title: tasks.title, status: tasks.status, dueDate: tasks.dueDate,
    priority: tasks.priority, goalId: tasks.goalId, projectId: tasks.projectId,
    completedAt: tasks.completedAt,
  }).from(tasks).where(isNull(tasks.deletedAt)).all();

  const tasksInPeriod = taskRows
    .filter((t) => (t.dueDate && t.dueDate >= start && t.dueDate <= end) || (t.completedAt && t.completedAt.slice(0, 10) >= start && t.completedAt.slice(0, 10) <= end))
    .map((t) => ({ id: t.id, title: t.title, status: t.status, dueDate: t.dueDate, priority: t.priority, goalId: t.goalId, projectId: t.projectId }))
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));

  const inScope = taskRows.filter((t) => t.dueDate && t.dueDate >= start && t.dueDate <= end);
  const tasksPending = inScope.filter((t) => t.status !== "done").length;
  const tasksDone = inScope.filter((t) => t.status === "done").length;
  const tasksOverdue = inScope.filter((t) => t.status !== "done" && t.dueDate! < today).length;

  // hábitos (dados reais)
  const activeHabits = db.select({ id: habits.id }).from(habits).where(eq(habits.status, "active")).all();
  const logs = db.select({ habitId: habitLogs.habitId, date: habitLogs.date, done: habitLogs.done })
    .from(habitLogs)
    .where(and(gte(habitLogs.date, start), lte(habitLogs.date, end)))
    .all();
  const habitLogsDone = logs.filter((l) => l.done).length;

  // finanças (mensal e anual; semanal fica fora para manter o contexto enxuto)
  let finance: PeriodContextData["finance"] = null;
  if (period !== "weekly") {
    if (period === "monthly") {
      const summary = await getFinanceSummary(key);
      finance = { incomeCents: summary.income, expenseCents: summary.expense, resultCents: summary.result };
    } else {
      const txs = db.select({ type: financeTransactions.type, amountCents: financeTransactions.amountCents, status: financeTransactions.status, date: financeTransactions.date })
        .from(financeTransactions)
        .where(and(gte(financeTransactions.date, start), lte(financeTransactions.date, end)))
        .all();
      const incomeCents = txs.filter((t) => t.type === "income" && t.status === "paid").reduce((a, b) => a + b.amountCents, 0);
      const expenseCents = txs.filter((t) => t.type === "expense" && t.status === "paid").reduce((a, b) => a + b.amountCents, 0);
      finance = { incomeCents, expenseCents, resultCents: incomeCents - expenseCents };
    }
  }

  return {
    events,
    tasksInPeriod,
    tasksPending,
    tasksDone,
    tasksOverdue,
    habitsActive: activeHabits.length,
    habitLogsDone,
    finance,
  };
}
