import { db } from "@/db";
import { schema } from "@/db";
import { and, desc, eq, isNull } from "drizzle-orm";
import type { Period } from "@/features/reports/period";
import { getProductivityStats } from "@/features/reports/queries";

const { timeEntries, tasks, projects, taskCategories } = schema;

export type TimeEntry = typeof timeEntries.$inferSelect;

export async function getTimeEntries(limit = 100): Promise<TimeEntry[]> {
  return db.select().from(timeEntries).orderBy(desc(timeEntries.startedAt)).limit(limit).all();
}

export async function getTimeEntriesInPeriod(p: Period): Promise<TimeEntry[]> {
  return db.select().from(timeEntries).all().filter((e) => e.date >= p.start && e.date <= p.end);
}

/** tarefas (não excluídas) para selecionar no Modo Foco */
export async function getTasksForFocus() {
  return db.select({ id: tasks.id, title: tasks.title, status: tasks.status, priority: tasks.priority, projectId: tasks.projectId, categoryId: tasks.categoryId })
    .from(tasks).where(isNull(tasks.deletedAt)).orderBy(desc(tasks.createdAt)).all();
}
export async function getTaskForFocus(id: string) { return db.select().from(tasks).where(and(eq(tasks.id, id), isNull(tasks.deletedAt))).get() ?? null; }

export async function getProjectsLiteFocus() { return db.select({ id: projects.id, name: projects.name }).from(projects).orderBy(projects.name).all(); }
export async function getCategoriesLiteFocus() { return db.select({ id: taskCategories.id, name: taskCategories.name, color: taskCategories.color }).from(taskCategories).orderBy(taskCategories.name).all(); }

function totalSec(entries: TimeEntry[]) { return entries.reduce((a, e) => a + e.durationSec, 0); }

export type TimeReport = {
  totalSec: number; sessions: number;
  byProject: Array<{ name: string; sec: number; pct: number }>;
  byCategory: Array<{ name: string; color: string; sec: number; pct: number }>;
  byTask: Array<{ id: string | null; name: string; sec: number; sessions: number }>;
  daily: Array<{ date: string; sec: number }>;
  tasksCompleted: number; completionRate: number; habitConsistency: number;
};

/** relatórios de produtividade + tempo (dados reais) */
export async function getTimeReports(p: Period): Promise<TimeReport> {
  const entries = await getTimeEntriesInPeriod(p);
  const total = totalSec(entries);

  const projectNames = new Map(db.select({ id: projects.id, name: projects.name }).from(projects).all().map((x) => [x.id, x.name]));
  const catMap = new Map(db.select().from(taskCategories).all().map((c) => [c.id, c]));
  const taskTitles = new Map(db.select({ id: tasks.id, title: tasks.title, projectId: tasks.projectId, categoryId: tasks.categoryId }).from(tasks).all().map((t) => [t.id, t]));

  // projeto do registro; senão projeto da tarefa vinculada
  function projectOf(e: TimeEntry): string {
    const pid = e.projectId ?? (e.taskId ? taskTitles.get(e.taskId)?.projectId ?? null : null);
    return pid ? (projectNames.get(pid) ?? "Projeto") : "Sem projeto";
  }
  function categoryOf(e: TimeEntry): { name: string; color: string } {
    const cid = e.categoryId ?? (e.taskId ? taskTitles.get(e.taskId)?.categoryId ?? null : null);
    const c = cid ? catMap.get(cid) : null;
    return { name: c?.name ?? "Sem categoria", color: c?.color ?? "#64748b" };
  }

  const projMap = new Map<string, number>();
  for (const e of entries) projMap.set(projectOf(e), (projMap.get(projectOf(e)) ?? 0) + e.durationSec);
  const byProject = [...projMap.entries()].map(([name, sec]) => ({ name, sec, pct: total ? Math.round((sec / total) * 100) : 0 })).sort((a, b) => b.sec - a.sec);

  const catAgg = new Map<string, { color: string; sec: number }>();
  for (const e of entries) { const c = categoryOf(e); const cur = catAgg.get(c.name) ?? { color: c.color, sec: 0 }; cur.sec += e.durationSec; catAgg.set(c.name, cur); }
  const byCategory = [...catAgg.entries()].map(([name, v]) => ({ name, color: v.color, sec: v.sec, pct: total ? Math.round((v.sec / total) * 100) : 0 })).sort((a, b) => b.sec - a.sec);

  const taskAgg = new Map<string | null, { name: string; sec: number; sessions: number }>();
  for (const e of entries) {
    const key = e.taskId; const name = e.taskId ? (taskTitles.get(e.taskId)?.title ?? e.title) : e.title;
    const cur = taskAgg.get(key) ?? { name, sec: 0, sessions: 0 }; cur.sec += e.durationSec; cur.sessions += 1; taskAgg.set(key, cur);
  }
  const byTask = [...taskAgg.entries()].map(([id, v]) => ({ id, name: v.name, sec: v.sec, sessions: v.sessions })).sort((a, b) => b.sec - a.sec);

  // série diária
  const days: string[] = []; { const s = new Date(p.start + "T00:00:00"); const e = new Date(p.end + "T00:00:00"); for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) days.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); }
  const daily = days.map((date) => ({ date, sec: entries.filter((e) => e.date === date).reduce((a, e) => a + e.durationSec, 0) }));

  const prod = await getProductivityStats(p);
  // consistência de hábitos: reuso reports.getPersonalStats? usar habits diretamente seria duplicar; reports já calcula. fallback 0 se indisponível.
  let habitConsistency = 0;
  try { const { getPersonalStats } = await import("@/features/reports/queries"); const ps = await getPersonalStats(p); habitConsistency = ps.habitConsistency ?? 0; } catch { habitConsistency = 0; }

  return { totalSec: total, sessions: entries.length, byProject, byCategory, byTask, daily, tasksCompleted: prod.completed, completionRate: prod.completionRate, habitConsistency };
}

