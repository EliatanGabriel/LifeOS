import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { schema } from "@/db";
import { addDaysISO } from "@/lib/time";
import { getHabits, getAllHabitLogs } from "@/features/habits/queries";
import { isScheduled, isDoneOnDate } from "@/features/habits/utils";

const { tasks, calendarEvents } = schema;

export type MyDayTask = typeof tasks.$inferSelect;
export type MyDayEvent = { id: string; title: string; date: string; startTime: string | null; endTime: string | null; categoryName: string | null; categoryColor: string | null };
export type MyDayHabit = { id: string; name: string; timeOfDay: string | null; done: boolean };

const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

function priorityRank(p: string) { return PRIORITY_RANK[p] ?? 2; }

/** tarefas + agenda + hábitos + progresso de um dia (dados reais) */
export async function getMyDay(date: string) {
  const dayStart = `${date}`;
  const nextDay = addDaysISO(date, 1);

  // tarefas programadas para o dia (não excluídas)
  const scheduled = db.select().from(tasks)
    .where(and(isNull(tasks.deletedAt), eq(tasks.dueDate, dayStart)))
    .orderBy(asc(tasks.dueTime)).all()
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || (a.dueTime ?? "99:99").localeCompare(b.dueTime ?? "99:99"));

  // tarefas atrasadas (dueDate < dia, não concluídas)
  const overdue = db.select().from(tasks)
    .where(and(isNull(tasks.deletedAt), sql`${tasks.dueDate} < ${dayStart}`, sql`${tasks.status} != 'done'`))
    .orderBy(asc(tasks.dueDate)).all()
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));

  // concluídas no dia (completedAt == dia) — inclui atrasadas concluídas hoje
  const completedOnDate = db.select().from(tasks)
    .where(and(isNull(tasks.deletedAt), sql`date(${tasks.completedAt}) >= ${dayStart}`, sql`date(${tasks.completedAt}) < ${nextDay}`))
    .all();

  // agenda do dia (cronológica; sem horário por último)
  const events: MyDayEvent[] = db.select({ event: calendarEvents, categoryName: schema.taskCategories.name, categoryColor: schema.taskCategories.color })
    .from(calendarEvents).leftJoin(schema.taskCategories, eq(calendarEvents.categoryId, schema.taskCategories.id))
    .where(eq(calendarEvents.date, dayStart))
    .orderBy(asc(calendarEvents.startTime)).all()
    .map((r) => ({ id: r.event.id, title: r.event.title, date: r.event.date, startTime: r.event.startTime, endTime: r.event.endTime, categoryName: r.categoryName, categoryColor: r.categoryColor }))
    .sort((a, b) => (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99"));

  // hábitos agendados no dia
  const habitRows = await getHabits();
  const habitLogs = await getAllHabitLogs();
  const habits: MyDayHabit[] = habitRows
    .filter((r) => r.habit.status === "active" && isScheduled(r.habit, date))
    .map((r) => {
      const logs = habitLogs.filter((l) => l.habitId === r.habit.id);
      return { id: r.habit.id, name: r.habit.name, timeOfDay: r.habit.timeOfDay, done: isDoneOnDate(r.habit, logs, date) };
    })
    .sort((a, b) => (a.timeOfDay ?? "99:99").localeCompare(b.timeOfDay ?? "99:99"));

  // progresso do dia (tarefas programadas para o dia)
  const planned = scheduled.length;
  const scheduledDone = scheduled.filter((t) => t.status === "done").length;
  const progressPct = planned ? Math.round((scheduledDone / planned) * 100) : 0;

  const habitsDone = habits.filter((h) => h.done).length;

  return {
    date,
    scheduled,
    overdue,
    completedOnDate,
    events,
    habits,
    progress: {
      tasksTotal: planned,
      tasksDone: scheduledDone,
      tasksRemaining: planned - scheduledDone,
      progressPct,
      habitsTotal: habits.length,
      habitsDone,
      habitsRemaining: habits.length - habitsDone,
      habitsPct: habits.length ? Math.round((habitsDone / habits.length) * 100) : 0,
    },
  };
}

export type MyDay = Awaited<ReturnType<typeof getMyDay>>;
