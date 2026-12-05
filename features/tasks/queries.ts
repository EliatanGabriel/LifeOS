import { and, asc, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { todayISO } from "@/lib/utils";

export async function getTaskSummary() {
  const today = todayISO();
  const [totalRow] = db
    .select({ count: sql<number>`count(*)` })
    .from(tasks)
    .where(isNull(tasks.deletedAt))
    .all();

  const [doneRow] = db
    .select({ count: sql<number>`count(*)` })
    .from(tasks)
    .where(and(isNull(tasks.deletedAt), eq(tasks.status, "done")))
    .all();

  const [todayRow] = db
    .select({ count: sql<number>`count(*)` })
    .from(tasks)
    .where(and(isNull(tasks.deletedAt), eq(tasks.dueDate, today), ne(tasks.status, "done")))
    .all();

  const [overdueRow] = db
    .select({ count: sql<number>`count(*)` })
    .from(tasks)
    .where(
      and(
        isNull(tasks.deletedAt),
        ne(tasks.status, "done"),
        sql`${tasks.dueDate} is not null and ${tasks.dueDate} < ${today}`,
      ),
    )
    .all();

  const total = Number(totalRow?.count ?? 0);
  const done = Number(doneRow?.count ?? 0);
  return {
    total,
    done,
    pending: total - done,
    today: Number(todayRow?.count ?? 0),
    overdue: Number(overdueRow?.count ?? 0),
  };
}

export async function getTodayTasks() {
  const today = todayISO();
  return db
    .select()
    .from(tasks)
    .where(and(isNull(tasks.deletedAt), eq(tasks.dueDate, today)))
    .orderBy(asc(tasks.status), desc(tasks.priority), asc(tasks.createdAt))
    .limit(8)
    .all();
}

export async function getRecentTasks() {
  return db
    .select()
    .from(tasks)
    .where(isNull(tasks.deletedAt))
    .orderBy(desc(tasks.createdAt))
    .limit(8)
    .all();
}

export async function getAllTasks() {
  return db
    .select()
    .from(tasks)
    .where(isNull(tasks.deletedAt))
    .orderBy(
      sql`case when ${tasks.status} = 'done' then 1 else 0 end`,
      sql`case when ${tasks.dueDate} is null then 1 else 0 end`,
      asc(tasks.dueDate),
      desc(tasks.createdAt),
    )
    .all();
}
