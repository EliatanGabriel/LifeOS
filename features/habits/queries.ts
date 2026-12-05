import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { habits, habitLogs, areas, goals, taskCategories } from "@/db/schema";
import { todayISO } from "@/lib/utils";
import { calcStreaks, consistencyLastNDays, countInPeriod, isDoneOnDate, isScheduled } from "./utils";

export async function getHabits() {
  return db.select({
    habit: habits, areaName: areas.name, areaColor: areas.color, goalTitle: goals.title, categoryName: taskCategories.name,
  }).from(habits)
    .leftJoin(areas, eq(habits.areaId, areas.id))
    .leftJoin(goals, eq(habits.goalId, goals.id))
    .leftJoin(taskCategories, eq(habits.categoryId, taskCategories.id))
    .orderBy(desc(habits.createdAt)).all();
}
export async function getHabitLogs(habitId: string) {
  return db.select().from(habitLogs).where(eq(habitLogs.habitId, habitId)).orderBy(desc(habitLogs.date), desc(habitLogs.createdAt)).all();
}
export async function getAllHabitLogs() {
  return db.select().from(habitLogs).all();
}
export async function getHabitDashboard() {
  const rows = await getHabits();
  const allLogs = await getAllHabitLogs();
  const today = todayISO();
  const items = rows.map((r) => {
    const logs = allLogs.filter((l) => l.habitId === r.habit.id);
    const streaks = calcStreaks(r.habit, logs);
    const consistency7 = consistencyLastNDays(r.habit, logs, 7);
    const consistency30 = consistencyLastNDays(r.habit, logs, 30);
    const scheduledToday = isScheduled(r.habit, today);
    const doneToday = isDoneOnDate(r.habit, logs, today);
    const periodCount = countInPeriod(r.habit, logs, today);
    return { ...r, logs, streaks, consistency7, consistency30, scheduledToday, doneToday, periodCount };
  });
  const active = items.filter((i) => i.habit.status === "active");
  const todayItems = active.filter((i) => i.scheduledToday || i.habit.frequencyType === "times_per_week" || i.habit.frequencyType === "times_per_month");
  const doneTodayCount = todayItems.filter((i) => i.doneToday).length;
  const rate = todayItems.length ? Math.round((doneTodayCount / todayItems.length) * 100) : 0;
  return { items, todayItems, doneTodayCount, todayTotal: todayItems.length, rate };
}
