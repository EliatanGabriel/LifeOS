import { db } from "@/db";
import { schema } from "@/db";
import { eq, isNull } from "drizzle-orm";
import { todayISO } from "@/lib/utils";
import { addDaysISO, startOfWeekISO } from "@/lib/time";
import { getHabits, getAllHabitLogs } from "@/features/habits/queries";
import { isScheduled, isDoneOnDate } from "@/features/habits/utils";
import { getProjects } from "@/features/projects/queries";
import { getGoals } from "@/features/goals/queries";
import { isGoalDueSoon, isGoalOverdue, goalPriorityRank } from "@/features/goals/utils";
import { getExpenseByCategory } from "@/features/finance/analytics";

const { tasks, calendarEvents, goalUpdates, financeTransactions, weeklyReviews } = schema;

export type WeekTask = { id: string; title: string; dueDate: string | null; dueTime: string | null; priority: string; status: string; categoryName?: string | null };

function inRange(d: string | null | undefined, start: string, end: string) { return !!d && d.slice(0, 10) >= start && d.slice(0, 10) <= end; }

export async function getWeeklyReview(weekStart: string) {
  const weekEnd = addDaysISO(weekStart, 6);
  const nextWeekStart = addDaysISO(weekStart, 7);
  const nextWeekEnd = addDaysISO(weekStart, 13);
  const today = todayISO();

  const allTasks = db.select().from(tasks).where(isNull(tasks.deletedAt)).all();
  const projects = await getProjects();
  const goals = await getGoals();
  const updates = db.select().from(goalUpdates).all();

  /* ---- 1. Resumo da semana (dados reais) ---- */
  const completedTasks = allTasks.filter((t) => t.status === "done" && inRange(t.completedAt, weekStart, weekEnd));
  const dueThisWeek = allTasks.filter((t) => inRange(t.dueDate, weekStart, weekEnd));
  const pendingWeek = dueThisWeek.filter((t) => t.status !== "done");
  const overdue = allTasks.filter((t) => t.status !== "done" && !!t.dueDate && t.dueDate.slice(0, 10) < today);
  const overdueWeek = pendingWeek.filter((t) => t.dueDate!.slice(0, 10) < weekEnd);
  const activeProjects = projects.filter((p) => p.status === "active");
  const goalsWithProgress = goals.filter((g) => updates.some((u) => u.goalId === g.goal.id && inRange(u.createdAt, weekStart, weekEnd)));

  // série diária de concluídas
  const dailyCompleted: Array<{ date: string; completed: number }> = [];
  for (let i = 0; i < 7; i++) { const d = addDaysISO(weekStart, i); dailyCompleted.push({ date: d, completed: completedTasks.filter((t) => t.completedAt!.slice(0, 10) === d).length }); }

  /* ---- 2. Hábitos ---- */
  const habitRows = await getHabits();
  const habitLogs = await getAllHabitLogs();
  const activeHabits = habitRows.filter((r) => r.habit.status === "active");
  const habitStats = activeHabits.map((r) => {
    const logs = habitLogs.filter((l) => l.habitId === r.habit.id);
    const daysInWeek: string[] = []; for (let i = 0; i < 7; i++) daysInWeek.push(addDaysISO(weekStart, i));
    const scheduledDays = daysInWeek.filter((d) => isScheduled(r.habit, d) && d <= today);
    const doneDays = scheduledDays.filter((d) => isDoneOnDate(r.habit, logs, d));
    // count-based habits (times_per_week/month): done if isDoneOnDate for any scheduled day this week
    const countBased = r.habit.frequencyType === "times_per_week" || r.habit.frequencyType === "times_per_month";
    const doneCount = countBased ? doneDays.length : doneDays.length;
    const scheduledCount = scheduledDays.length;
    const consistency = scheduledCount ? Math.round((doneCount / scheduledCount) * 100) : (countBased && doneCount ? 100 : 0);
    const doneThisWeek = logs.filter((l) => l.done && inRange(l.date, weekStart, weekEnd));
    return { id: r.habit.id, name: r.habit.name, scheduledCount, doneCount, doneLogs: doneThisWeek.length, consistency, doneDays: doneDays.map((d) => d.slice(8, 10)), needsAttention: scheduledCount > 0 && consistency < 100 };
  });
  const habitsRealized = habitStats.reduce((a, h) => a + h.doneLogs, 0);
  const schedTotal = habitStats.reduce((a, h) => a + h.scheduledCount, 0);
  const schedDone = habitStats.reduce((a, h) => a + h.doneCount, 0);
  const habitConsistency = schedTotal ? Math.round((schedDone / schedTotal) * 100) : 0;
  const habitDays = [...new Set(habitLogs.filter((l) => l.done && inRange(l.date, weekStart, weekEnd)).map((l) => l.date.slice(0, 10)))].sort();

  /* ---- 3. Finanças da semana ---- */
  const txs = db.select().from(financeTransactions).all().filter((t) => t.status === "paid" && inRange(t.date, weekStart, weekEnd));
  const income = txs.filter((t) => t.type === "income").reduce((a, t) => a + t.amountCents, 0);
  const expense = txs.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0);
  const topCategories = await getExpenseByCategory(weekStart, weekEnd);

  /* ---- 4. Análise (itens reais; sem inventar) ---- */
  const goalsNearDeadline = goals.filter((g) => isGoalOverdue(g.goal) || isGoalDueSoon(g.goal, 7)).sort((a, b) => (a.goal.targetDate ?? "9999").localeCompare(b.goal.targetDate ?? "9999"));
  const needsReorganize = [...overdue.map((t) => ({ id: t.id, title: t.title, reason: "atrasada" as const })), ...pendingWeek.map((t) => ({ id: t.id, title: t.title, reason: "pendente na semana" as const }))];

  /* ---- 5. Próxima semana ---- */
  const eventsNext = db.select().from(calendarEvents).all().filter((e) => inRange(e.date, nextWeekStart, nextWeekEnd)).sort((a, b) => (a.date + (a.startTime ?? "")).localeCompare(b.date + (b.startTime ?? "")));
  const tasksNext = allTasks.filter((t) => t.status !== "done" && inRange(t.dueDate, nextWeekStart, nextWeekEnd));
  const importantNext = [...tasksNext].sort((a, b) => prioRank(a.priority) - prioRank(b.priority)).slice(0, 8);
  const priorityGoals = goals.filter((g) => g.goal.status === "active").sort((a, b) => goalPriorityRank(a.goal.priority) - goalPriorityRank(b.goal.priority)).slice(0, 5);

  return {
    weekStart, weekEnd, nextWeekStart, nextWeekEnd,
    summary: {
      tasksCompleted: completedTasks.length,
      tasksPending: pendingWeek.length, // pendentes com prazo na semana
      tasksPendingWeek: pendingWeek.length,
      tasksOverdue: overdue.length,
      tasksOverdueWeek: overdueWeek.length,
      projectsActive: activeProjects.length,
      goalsWithProgress: goalsWithProgress.length,
    },
    dailyCompleted,
    habits: { items: habitStats, realized: habitsRealized, consistency: habitConsistency, days: habitDays, needsAttention: habitStats.filter((h) => h.needsAttention) },
    finance: { income, expense, balance: income - expense, topCategories: topCategories.slice(0, 5) },
    analysis: {
      advances: completedTasks.slice(0, 5).map((t) => t.title),
      goalsWithProgress: goalsWithProgress.map((g) => g.goal.title),
      pending: needsReorganize.slice(0, 8),
      goalsNearDeadline: goalsNearDeadline.slice(0, 5).map((g) => ({ id: g.goal.id, title: g.goal.title, targetDate: g.goal.targetDate, overdue: isGoalOverdue(g.goal) })),
      needsReorganize: needsReorganize.slice(0, 8),
    },
    nextWeek: { events: eventsNext.slice(0, 8), importantTasks: importantNext, priorityGoals: priorityGoals.map((g) => ({ id: g.goal.id, title: g.goal.title, progressPercent: g.goal.progressPercent, targetDate: g.goal.targetDate })), },
  };
}

const PRIO: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
function prioRank(p: string) { return PRIO[p] ?? 2; }

export type WeeklyReviewData = Awaited<ReturnType<typeof getWeeklyReview>>;

/* ---------- Histórico (revisões salvas + dados por semana) ---------- */
export async function getSavedWeeklyReview(weekStart: string) {
  return db.select().from(weeklyReviews).where(eq(weeklyReviews.weekStart, weekStart)).get() ?? null;
}

export async function getWeeklyReviewHistory(limit = 12) {
  // revisões salvas ordenadas por semana desc + dados calculados por semana
  const saved = db.select().from(weeklyReviews).all().sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  const savedMap = new Map(saved.map((s) => [s.weekStart, s]));
  const weeks = [...saved.map((s) => s.weekStart)];
  // incluir semana atual se não houver salva
  const current = startOfWeekISO(todayISO(), 1);
  if (!savedMap.has(current)) weeks.push(current);
  const uniq = [...new Set(weeks)].sort((a, b) => b.localeCompare(a)).slice(0, limit);
  const items = await Promise.all(uniq.map(async (ws) => {
    const data = await getWeeklyReview(ws);
    const savedReview = savedMap.get(ws) ?? null;
    return { weekStart: ws, weekEnd: addDaysISO(ws, 6), saved: savedReview, summary: data.summary, finance: data.finance, habitsConsistency: data.habits.consistency };
  }));
  return items;
}
