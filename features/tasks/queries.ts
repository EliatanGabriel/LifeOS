import { and, asc, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { tasks, taskSubitems, taskCategories, projects, goals, areas, timeEntries, activityLog } from "@/db/schema";
import { todayISO } from "@/lib/utils";

export type TaskRow = typeof tasks.$inferSelect & {
  categoryName: string | null;
  categoryColor: string | null;
  projectName: string | null;
  subitemsTotal: number;
  subitemsDone: number;
};

export async function getCategories() {
  return db.select().from(taskCategories).orderBy(asc(taskCategories.name)).all();
}

export async function getProjectsLite() {
  return db.select({ id: projects.id, name: projects.name }).from(projects).orderBy(asc(projects.name)).all();
}

export async function getTaskSummary() {
  const today = todayISO();
  const all = db.select().from(tasks).where(isNull(tasks.deletedAt)).all();
  const total = all.length;
  const done = all.filter((t) => t.status === "done").length;
  const todayCount = all.filter((t) => t.dueDate === today && t.status !== "done").length;
  const overdue = all.filter((t) => t.dueDate && t.dueDate < today && t.status !== "done").length;
  return { total, done, pending: total - done, today: todayCount, overdue };
}

export async function getTodayTasks() {
  const today = todayISO();
  return db.select().from(tasks)
    .where(and(isNull(tasks.deletedAt), eq(tasks.dueDate, today), ne(tasks.status, "done")))
    .orderBy(desc(tasks.priority), asc(tasks.dueTime), asc(tasks.createdAt))
    .limit(8).all();
}

export async function getUpcomingTasks() {
  const today = todayISO();
  return db.select().from(tasks)
    .where(and(isNull(tasks.deletedAt), ne(tasks.status, "done"), sql`${tasks.dueDate} is not null and ${tasks.dueDate} >= ${today}`))
    .orderBy(asc(tasks.dueDate), asc(tasks.dueTime), desc(tasks.priority))
    .limit(8).all();
}

export async function getTasksWithMeta(): Promise<TaskRow[]> {
  const rows = db.select({
    task: tasks,
    categoryName: taskCategories.name,
    categoryColor: taskCategories.color,
    projectName: projects.name,
  })
    .from(tasks)
    .leftJoin(taskCategories, eq(tasks.categoryId, taskCategories.id))
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .where(isNull(tasks.deletedAt))
    .orderBy(
      sql`case when ${tasks.status} = 'done' then 1 else 0 end`,
      sql`case when ${tasks.dueDate} is null then 1 else 0 end`,
      asc(tasks.dueDate),
      asc(tasks.dueTime),
      desc(tasks.createdAt),
    ).all();

  const ids = rows.map((r) => r.task.id);
  const subs = ids.length
    ? db.select().from(taskSubitems).where(inArray(taskSubitems.taskId, ids)).all()
    : [];
  const byTask = new Map<string, { total: number; done: number }>();
  for (const s of subs) {
    const cur = byTask.get(s.taskId) ?? { total: 0, done: 0 };
    cur.total += 1;
    if (s.done) cur.done += 1;
    byTask.set(s.taskId, cur);
  }

  return rows.map((r) => ({
    ...r.task,
    categoryName: r.categoryName ?? null,
    categoryColor: r.categoryColor ?? null,
    projectName: r.projectName ?? null,
    subitemsTotal: byTask.get(r.task.id)?.total ?? 0,
    subitemsDone: byTask.get(r.task.id)?.done ?? 0,
  }));
}

export async function getSubitems(taskId: string) {
  return db.select().from(taskSubitems).where(eq(taskSubitems.taskId, taskId)).orderBy(asc(taskSubitems.order), asc(taskSubitems.createdAt)).all();
}

export async function getSubitemsForTasks(taskIds: string[]) {
  if (taskIds.length === 0) return [] as (typeof taskSubitems.$inferSelect)[];
  return db.select().from(taskSubitems).where(inArray(taskSubitems.taskId, taskIds)).orderBy(asc(taskSubitems.order), asc(taskSubitems.createdAt)).all();
}

export async function getAllTasks() {
  return db.select().from(tasks).where(isNull(tasks.deletedAt)).orderBy(desc(tasks.createdAt)).all();
}


export async function getGoalsLite() {
  return db.select({ id: goals.id, name: goals.title }).from(goals).orderBy(asc(goals.title)).all();
}
export async function getAreasLite() {
  return db.select({ id: areas.id, name: areas.name }).from(areas).orderBy(asc(areas.name)).all();
}


export async function getTaskById(id: string): Promise<TaskRow | null> {
  const rows = await getTasksWithMeta();
  return rows.find((t) => t.id === id) ?? null;
}

/** histórico de alterações da tarefa (activity_log) */
export async function getTaskHistory(taskId: string) {
  return db.select().from(activityLog)
    .where(and(eq(activityLog.entityType, "task"), eq(activityLog.entityId, taskId)))
    .orderBy(desc(activityLog.createdAt)).all();
}

/** registros de tempo da tarefa (time_entries — não duplica; lê o módulo de Foco) */
export async function getTaskTimeEntries(taskId: string) {
  return db.select().from(timeEntries).where(eq(timeEntries.taskId, taskId)).orderBy(desc(timeEntries.createdAt)).all();
}

/** tempo total registrado (segundos) para a tarefa */
export async function getTaskTimeSpentSec(taskId: string): Promise<number> {
  const rows = db.select({ durationSec: timeEntries.durationSec }).from(timeEntries).where(eq(timeEntries.taskId, taskId)).all();
  return rows.reduce((a, r) => a + (r.durationSec || 0), 0);
}
