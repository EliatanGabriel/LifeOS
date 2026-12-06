import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { schema } from "@/db";
import { todayISO } from "@/lib/utils";
import { addDaysISO } from "@/lib/time";
import { getTaskSummary, getTodayTasks } from "@/features/tasks/queries";
import { getProjects } from "@/features/projects/queries";
import { getGoals } from "@/features/goals/queries";
import { getHabitDashboard } from "@/features/habits/queries";
import { getRoutines } from "@/features/routines/queries";
import { getAreas } from "@/features/areas/queries";
import { getLatestWheel } from "@/features/planning/queries";
import { getKnowledgeDashboard } from "@/features/knowledge/queries";
import { getFinanceSummary } from "@/features/finance/queries";
import { getInboxItems } from "@/features/inbox/queries";
import { getRecentActivity } from "@/features/activity/queries";
import { getInsights } from "@/features/insights/queries";
import { getUnreadCount } from "@/features/notifications/queries";
import { getAchievements } from "@/features/automations/queries";
import { monthKey } from "@/features/finance/utils";
import { DEFAULT_LAYOUT, WIDGET_REGISTRY, type WidgetInstance } from "./widgets-registry";


const { dashboardLayouts, notes, journalEntries, calendarEvents, tasks, financeTransactions } = schema;

export type DashboardData = {
  today: string;
  summary: Awaited<ReturnType<typeof getTaskSummary>>;
  todayTasks: Awaited<ReturnType<typeof getTodayTasks>>;
  projects: Awaited<ReturnType<typeof getProjects>>;
  goals: Awaited<ReturnType<typeof getGoals>>;
  habits: Awaited<ReturnType<typeof getHabitDashboard>>;
  routines: Awaited<ReturnType<typeof getRoutines>>;
  areas: Awaited<ReturnType<typeof getAreas>>;
  latestWheel: Awaited<ReturnType<typeof getLatestWheel>>;
  knowledge: Awaited<ReturnType<typeof getKnowledgeDashboard>>;
  finance: Awaited<ReturnType<typeof getFinanceSummary>>;
  inboxCount: number;
  recentActivity: Awaited<ReturnType<typeof getRecentActivity>>;
  insights: Awaited<ReturnType<typeof getInsights>>;
  unreadNotifications: number;
  achievements: Awaited<ReturnType<typeof getAchievements>>;
  upcomingEvents: Array<{ id: string; title: string; date: string; startTime: string | null; categoryName: string | null; categoryColor: string | null }>;
  notesRecent: Array<{ id: string; title: string; updatedAt: string }>;
  journalRecent: Array<{ id: string; date: string; title: string | null; createdAt: string }>;
  completedThisMonth: number;
  financeMonthly: Array<{ month: string; income: number; expense: number }>;
};

export async function getDashboardData(): Promise<DashboardData> {
  const today = todayISO();
  const month = monthKey(today);
  const [
    summary, todayTasks, projects, inbox, goals, habits, routines, areas, latestWheel, knowledge, finance, recentActivity, insights, unreadNotifications, achievements,
  ] = await Promise.all([
    getTaskSummary(), getTodayTasks(), getProjects(), getInboxItems(), getGoals(), getHabitDashboard(), getRoutines(), getAreas(), getLatestWheel(), getKnowledgeDashboard(),
    getFinanceSummary(month), getRecentActivity(12), getInsights(), getUnreadCount(), getAchievements(8),
  ]);

  const upcomingEvents = db.select({ event: calendarEvents, categoryName: schema.taskCategories.name, categoryColor: schema.taskCategories.color })
    .from(calendarEvents).leftJoin(schema.taskCategories, eq(calendarEvents.categoryId, schema.taskCategories.id))
    .where(and(sql`${calendarEvents.date} >= ${today}`, sql`${calendarEvents.date} <= ${addDaysISO(today, 7)}`))
    .orderBy(asc(calendarEvents.date), asc(calendarEvents.startTime)).limit(8).all()
    .map((r) => ({ id: r.event.id, title: r.event.title, date: r.event.date, startTime: r.event.startTime, categoryName: r.categoryName, categoryColor: r.categoryColor }));

  const notesRecent = db.select({ id: notes.id, title: notes.title, updatedAt: notes.updatedAt }).from(notes).where(isNull(notes.deletedAt)).orderBy(desc(notes.updatedAt)).limit(5).all();
  const journalRecent = db.select({ id: journalEntries.id, date: journalEntries.date, title: journalEntries.title, createdAt: journalEntries.createdAt }).from(journalEntries).orderBy(desc(journalEntries.createdAt)).limit(5).all();

  const monthStart = `${month}-01`;
  const completedThisMonth = Number(db.select({ c: sql<number>`count(*)` }).from(tasks).where(and(isNull(tasks.deletedAt), eq(tasks.status, "done"), sql`date(${tasks.completedAt}) >= ${monthStart}`)).get()?.c ?? 0);

  // evolução financeira (últimos 12 meses)
  const allTx = db.select().from(financeTransactions).where(eq(financeTransactions.status, "paid")).all();
  const now = new Date();
  const financeMonthly: Array<{ month: string; income: number; expense: number }> = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const mTx = allTx.filter((t) => t.date.slice(0, 7) === key);
    financeMonthly.push({ month: key, income: mTx.filter((t) => t.type === "income").reduce((a, t) => a + t.amountCents, 0), expense: mTx.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0) });
  }

  return {
    today, summary, todayTasks, projects, goals, habits, routines, areas, latestWheel, knowledge, finance,
    inboxCount: inbox.filter((i) => i.status === "inbox").length,
    recentActivity, insights, unreadNotifications, achievements, upcomingEvents, notesRecent, journalRecent, completedThisMonth, financeMonthly,
  };
}

/* ---------- layout persistido ---------- */

export async function getDashboardLayout(): Promise<WidgetInstance[]> {
  const row = db.select().from(dashboardLayouts).where(eq(dashboardLayouts.id, "default")).get();
  if (!row) return DEFAULT_LAYOUT;
  try {
    const parsed = JSON.parse(row.layout) as WidgetInstance[];
    if (!Array.isArray(parsed)) return DEFAULT_LAYOUT;
    // remove widgets desconhecidos
    return parsed.filter((w) => WIDGET_REGISTRY[w.id]);
  } catch { return DEFAULT_LAYOUT; }
}

export async function saveDashboardLayout(layout: WidgetInstance[]): Promise<void> {
  const now = new Date().toISOString();
  const clean = layout.filter((w) => WIDGET_REGISTRY[w.id]).map((w) => ({ id: w.id, hidden: !!w.hidden, size: w.size, kpis: w.kpis }));
  db.insert(dashboardLayouts).values({ id: "default", layout: JSON.stringify(clean), updatedAt: now })
    .onConflictDoUpdate({ target: dashboardLayouts.id, set: { layout: JSON.stringify(clean), updatedAt: now } }).run();
}
