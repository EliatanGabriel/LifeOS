import { and, asc, eq, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  tasks, taskCategories, projects, goals, habits, habitLogs, routineLogs, routines, routineItems,
  financeTransactions, financeCategories, financeAccounts, financeInvestments, financeAssets, financeLiabilities, financeBudgets, financePayables,
  wheelAssessments, wheelScores, notes, knowledgePages, areas,
} from "@/db/schema";
import { previousPeriod, type Period } from "./period";

/* ---------- helpers ---------- */
function inRange(col: typeof tasks.completedAt, start: string, end: string) {
  return and(sql`${col} is not null`, sql`date(${col}) >= ${start}`, sql`date(${col}) <= ${end}`);
}

function dailySeries(start: string, end: string): string[] {
  const out: string[] = [];
  const d = new Date(start + "T00:00:00");
  const e = new Date(end + "T00:00:00");
  while (d <= e) { out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); d.setDate(d.getDate() + 1); }
  return out;
}

/* ================================================================== */

export type ProductivityStats = {
  completed: number; created: number; pending: number; overdue: number; completionRate: number;
  series: Array<{ date: string; completed: number }>;
  byCategory: Array<{ name: string; count: number; color: string }>;
  projectsCompleted: number;
};

export async function getProductivityStats(p: Period): Promise<ProductivityStats> {
  const all = db.select().from(tasks).where(isNull(tasks.deletedAt)).all();
  const cats = new Map(db.select().from(taskCategories).all().map((c) => [c.id, c]));
  const completedRows = all.filter((t) => t.status === "done" && t.completedAt && t.completedAt.slice(0, 10) >= p.start && t.completedAt.slice(0, 10) <= p.end);
  const createdRows = all.filter((t) => t.createdAt.slice(0, 10) >= p.start && t.createdAt.slice(0, 10) <= p.end);
  const today = new Date().toISOString().slice(0, 10);
  const pending = all.filter((t) => t.status !== "done").length;
  const overdue = all.filter((t) => t.status !== "done" && t.dueDate && t.dueDate < today).length;
  const denom = createdRows.length + completedRows.filter((t) => !createdRows.includes(t)).length;
  const completionRate = denom > 0 ? Math.round((completedRows.length / denom) * 100) : (completedRows.length > 0 ? 100 : 0);

  const dates = dailySeries(p.start, p.end);
  const series = dates.map((date) => ({ date, completed: completedRows.filter((t) => t.completedAt!.slice(0, 10) === date).length }));

  const catMap = new Map<string, number>();
  for (const t of completedRows) { const key = t.categoryId ?? "__none"; catMap.set(key, (catMap.get(key) ?? 0) + 1); }
  const byCategory = [...catMap.entries()].map(([key, count]) => ({
    name: key === "__none" ? "Sem categoria" : (cats.get(key)?.name ?? "Categoria"),
    color: key === "__none" ? "#94a3b8" : (cats.get(key)?.color ?? "#64748b"),
    count,
  })).sort((a, b) => b.count - a.count);

  const projectsCompleted = db.select().from(projects).where(and(eq(projects.status, "done"), sql`date(${projects.updatedAt}) >= ${p.start}`, sql`date(${projects.updatedAt}) <= ${p.end}`)).all().length;

  return { completed: completedRows.length, created: createdRows.length, pending, overdue, completionRate, series, byCategory, projectsCompleted };
}

/* ---------- Desenvolvimento pessoal ---------- */

export type PersonalStats = {
  goalsAchieved: number; goalsActive: number; avgGoalProgress: number;
  habitConsistency: number; habitBestStreak: number;
  routineCompletion: number; routinesActive: number;
  wheelHistory: Array<{ date: string; avg: number }>; wheelEvolution: Array<{ area: string; delta: number; latest: number }>;
  notesCreated: number; knowledgeCreated: number;
};

export async function getPersonalStats(p: Period): Promise<PersonalStats> {
  const allGoals = db.select().from(goals).all();
  const goalsAchieved = allGoals.filter((g) => g.status === "done" && g.updatedAt.slice(0, 10) >= p.start && g.updatedAt.slice(0, 10) <= p.end).length;
  const goalsActive = allGoals.filter((g) => g.status === "active").length;
  const activeOrDone = allGoals.filter((g) => g.status !== "archived");
  const avgGoalProgress = activeOrDone.length ? Math.round(activeOrDone.reduce((a, g) => a + g.progressPercent, 0) / activeOrDone.length) : 0;

  // hábitos
  const activeHabits = db.select().from(habits).where(eq(habits.status, "active")).all();
  const logs = db.select().from(habitLogs).all();
  const periodDays = dailySeries(p.start, p.end);
  let scheduledTotal = 0; let doneTotal = 0;
  const { isScheduled } = await import("@/features/habits/utils");
  for (const h of activeHabits) {
    for (const date of periodDays) {
      if (!isScheduled(h, date)) continue;
      if (h.frequencyType === "times_per_week" || h.frequencyType === "times_per_month") continue;
      scheduledTotal++;
      if (logs.some((l) => l.habitId === h.id && l.date === date && l.done)) doneTotal++;
    }
  }
  const habitConsistency = scheduledTotal ? Math.round((doneTotal / scheduledTotal) * 100) : 0;
  // melhor sequência simples
  let best = 0;
  for (const h of activeHabits) {
    const doneDates = new Set(logs.filter((l) => l.habitId === h.id && l.done).map((l) => l.date));
    let run = 0;
    const sorted = [...doneDates].sort();
    for (let i = 0; i < sorted.length; i++) {
      if (i === 0) { run = 1; best = Math.max(best, 1); continue; }
      const prev = new Date(sorted[i - 1] + "T00:00:00"); const cur = new Date(sorted[i] + "T00:00:00");
      if (Math.round((cur.getTime() - prev.getTime()) / 86400000) === 1) run++; else run = 1;
      best = Math.max(best, run);
    }
  }

  // rotinas
  const routineRows = db.select().from(routines).where(eq(routines.isActive, true)).all();
  const routineLogsRows = db.select().from(routineLogs).all();
  const routineItemsRows = db.select().from(routineItems).all();
  let routineScheduled = 0; let routineDone = 0;
  for (const r of routineRows) {
    const items = routineItemsRows.filter((i) => i.routineId === r.id);
    for (const date of periodDays) {
      routineScheduled += items.length;
      routineDone += routineLogsRows.filter((l) => l.routineId === r.id && l.date === date && l.done).length;
    }
  }
  const routineCompletion = routineScheduled ? Math.min(100, Math.round((routineDone / routineScheduled) * 100)) : 0;

  // Roda da Vida
  const assessments = db.select().from(wheelAssessments).orderBy(asc(wheelAssessments.date)).all();
  const scores = db.select().from(wheelScores).all();
  const wheelHistory = assessments.map((a) => { const sc = scores.filter((s) => s.assessmentId === a.id); return { date: a.date, avg: sc.length ? Math.round((sc.reduce((x, s) => x + s.score, 0) / sc.length) * 10) / 10 : 0 }; });
  // áreas que mais evoluíram (última vs anterior avaliação)
  let wheelEvolution: Array<{ area: string; delta: number; latest: number }> = [];
  if (assessments.length >= 2) {
    const last = assessments[assessments.length - 1]; const prev = assessments[assessments.length - 2];
    const lastScores = scores.filter((s) => s.assessmentId === last.id); const prevScores = scores.filter((s) => s.assessmentId === prev.id);
    wheelEvolution = lastScores.map((s) => { const ps = prevScores.find((x) => x.areaId === s.areaId || x.areaName === s.areaName); return { area: s.areaName, delta: ps ? s.score - ps.score : 0, latest: s.score }; }).sort((a, b) => b.delta - a.delta);
  }

  const notesCreated = db.select().from(notes).where(and(isNull(notes.deletedAt), sql`date(${notes.createdAt}) >= ${p.start}`, sql`date(${notes.createdAt}) <= ${p.end}`)).all().length;
  const knowledgeCreated = db.select().from(knowledgePages).where(and(sql`date(${knowledgePages.createdAt}) >= ${p.start}`, sql`date(${knowledgePages.createdAt}) <= ${p.end}`)).all().length;

  return { goalsAchieved, goalsActive, avgGoalProgress, habitConsistency, habitBestStreak: best, routineCompletion, routinesActive: routineRows.length, wheelHistory, wheelEvolution, notesCreated, knowledgeCreated };
}

/* ---------- Finanças ---------- */

export type FinanceStats = {
  income: number; expense: number; balance: number; netWorth: number;
  totalBalance: number; investedCurrent: number; investedTotal: number; assets: number; liabilities: number;
  netWorthSeries: Array<{ month: string; value: number }>;
  monthly: Array<{ month: string; income: number; expense: number }>;
  byCategory: Array<{ name: string; amount: number; color: string }>;
  budgetPlanned: number; budgetSpent: number;
};

function accountBalances(): Array<{ id: string; balanceCents: number }> {
  const accounts = db.select().from(financeAccounts).all();
  const txs = db.select().from(financeTransactions).where(eq(financeTransactions.status, "paid")).all();
  return accounts.map((a) => {
    let bal = a.initialBalanceCents;
    for (const t of txs) {
      if (t.type === "income" && t.accountId === a.id) bal += t.amountCents;
      if (t.type === "expense" && t.accountId === a.id) bal -= t.amountCents;
      if (t.type === "transfer" && t.accountId === a.id) bal -= t.amountCents;
      if (t.type === "transfer" && t.toAccountId === a.id) bal += t.amountCents;
      if (t.type === "card_payment" && t.accountId === a.id) bal -= t.amountCents;
    }
    return { id: a.id, balanceCents: bal, archivedAt: a.archivedAt } as { id: string; balanceCents: number };
  });
}

export async function getFinanceStats(p: Period): Promise<FinanceStats> {
  const txs = db.select().from(financeTransactions).where(eq(financeTransactions.status, "paid")).all();
  const inPeriod = txs.filter((t) => t.date >= p.start && t.date <= p.end);
  const income = inPeriod.filter((t) => t.type === "income").reduce((a, t) => a + t.amountCents, 0);
  const expense = inPeriod.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0);
  const balance = income - expense;

  const balances = accountBalances();
  const totalBalance = balances.filter((b) => !("archivedAt" in b) || !(b as { archivedAt?: string }).archivedAt).reduce((a, b) => a + b.balanceCents, 0);
  const investments = db.select().from(financeInvestments).all();
  const investedCurrent = investments.reduce((a, i) => a + i.currentCents, 0);
  const investedTotal = investments.reduce((a, i) => a + i.investedCents, 0);
  const assets = db.select().from(financeAssets).all().reduce((a, x) => a + x.valueCents, 0);
  const liabilities = db.select().from(financeLiabilities).all().reduce((a, x) => a + x.balanceCents, 0);
  const payablesPending = db.select().from(financePayables).all().filter((x) => x.status === "pending" || x.status === "partial").reduce((a, x) => a + (x.amountCents - x.paidCents), 0);
  const netWorth = totalBalance + investedCurrent + assets - liabilities - payablesPending;

  // evolução patrimonial: patrimônio ao fim de cada mês (últimos 12 meses + atual)
  const now = new Date();
  const netWorthSeries: Array<{ month: string; value: number }> = [];
  const sortedTx = [...txs].sort((a, b) => a.date.localeCompare(b.date));
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i + 1, 0); // último dia do mês
    const endDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const monthKey = endDate.slice(0, 7);
    let bal = 0;
    const accs = db.select().from(financeAccounts).all();
    for (const a of accs) {
      let v = a.initialBalanceCents;
      for (const t of sortedTx) { if (t.date > endDate) break; if (t.type === "income" && t.accountId === a.id) v += t.amountCents; if (t.type === "expense" && t.accountId === a.id) v -= t.amountCents; if (t.type === "transfer" && t.accountId === a.id) v -= t.amountCents; if (t.type === "transfer" && t.toAccountId === a.id) v += t.amountCents; if (t.type === "card_payment" && t.accountId === a.id) v -= t.amountCents; }
      bal += v;
    }
    netWorthSeries.push({ month: monthKey, value: bal + investedCurrent + assets - liabilities });
  }

  // comparação mensal (últimos 12 meses)
  const monthly: Array<{ month: string; income: number; expense: number }> = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const mTx = txs.filter((t) => t.date.slice(0, 7) === key);
    monthly.push({ month: key, income: mTx.filter((t) => t.type === "income").reduce((a, t) => a + t.amountCents, 0), expense: mTx.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0) });
  }

  // despesas por categoria no período
  const cats = new Map(db.select().from(financeCategories).all().map((c) => [c.id, c]));
  const catMap = new Map<string, number>();
  for (const t of inPeriod.filter((t) => t.type === "expense")) { const k = t.categoryId ?? "__none"; catMap.set(k, (catMap.get(k) ?? 0) + t.amountCents); }
  const byCategory = [...catMap.entries()].map(([k, amount]) => ({ name: k === "__none" ? "Sem categoria" : (cats.get(k)?.name ?? "Categoria"), amount, color: k === "__none" ? "#94a3b8" : (cats.get(k)?.color ?? "#64748b") })).sort((a, b) => b.amount - a.amount);

  // orçamento do mês atual
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const budgets = db.select().from(financeBudgets).where(eq(financeBudgets.month, month)).all();
  const budgetPlanned = budgets.reduce((a, b) => a + b.plannedCents, 0);
  const monthStart = `${month}-01`; const monthEnd = `${month}-31`;
  const monthTx = txs.filter((t) => t.type === "expense" && t.date >= monthStart && t.date <= monthEnd);
  let budgetSpent = 0;
  for (const b of budgets) budgetSpent += monthTx.filter((t) => (t.categoryId ?? null) === (b.categoryId ?? null)).reduce((a, t) => a + t.amountCents, 0);

  return { income, expense, balance, netWorth, totalBalance, investedCurrent, investedTotal, assets, liabilities, netWorthSeries, monthly, byCategory, budgetPlanned, budgetSpent };
}

/* ---------- Comparação temporal ---------- */

export type Comparison = { current: number; previous: number; deltaPct: number | null };

export async function getComparison(p: Period): Promise<{ prev: Period; tasks: Comparison; income: Comparison; expense: Comparison; habits: Comparison }> {
  const prev = previousPeriod(p);
  const curProd = await getProductivityStats(p); const prevProd = await getProductivityStats(prev);
  const curFin = await getFinanceStats(p); const prevFin = await getFinanceStats(prev);
  const curPersonal = await getPersonalStats(p); const prevPersonal = await getPersonalStats(prev);
  const mk = (cur: number, pre: number): Comparison => ({ current: cur, previous: pre, deltaPct: pre === 0 ? (cur === 0 ? 0 : null) : Math.round(((cur - pre) / pre) * 100) });
  return {
    prev,
    tasks: mk(curProd.completed, prevProd.completed),
    income: mk(curFin.income, prevFin.income),
    expense: mk(curFin.expense, prevFin.expense),
    habits: mk(curPersonal.habitConsistency, prevPersonal.habitConsistency),
  };
}

/* áreas que mais evoluíram (atividade por área) */
export async function getAreaProgress(p: Period): Promise<Array<{ name: string; color: string; tasksCompleted: number; habitsDone: number }>> {
  const areaRows = db.select().from(areas).all();
  const taskRows = db.select().from(tasks).where(and(isNull(tasks.deletedAt), eq(tasks.status, "done"))).all();
  const logs = db.select().from(habitLogs).where(eq(habitLogs.done, true)).all();
  const habitArea = new Map(db.select().from(habits).all().map((h) => [h.id, h.areaId]));
  return areaRows.map((a) => ({
    name: a.name, color: a.color,
    tasksCompleted: taskRows.filter((t) => t.areaId === a.id && t.completedAt && t.completedAt.slice(0, 10) >= p.start && t.completedAt.slice(0, 10) <= p.end).length,
    habitsDone: logs.filter((l) => habitArea.get(l.habitId) === a.id && l.date >= p.start && l.date <= p.end).length,
  })).sort((x, y) => (y.tasksCompleted + y.habitsDone) - (x.tasksCompleted + x.habitsDone));
}

/* reexport util p/ página */
export { previousPeriod };
export const _unused = { ne, inRange };
