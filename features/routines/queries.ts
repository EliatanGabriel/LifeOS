import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { routines, routineItems, routineLogs, habits } from "@/db/schema";
import { todayISO } from "@/lib/utils";

export async function getRoutines() {
  return db.select().from(routines).orderBy(desc(routines.createdAt)).all();
}
export async function getRoutineById(id: string) { return db.select().from(routines).where(eq(routines.id,id)).get(); }
export async function getRoutineItems(routineId: string) {
  return db.select({ item: routineItems, habitName: habits.name }).from(routineItems).leftJoin(habits, eq(routineItems.habitId, habits.id)).where(eq(routineItems.routineId, routineId)).orderBy(asc(routineItems.order), asc(routineItems.createdAt)).all();
}
export async function getRoutineLogsToday(routineId: string) {
  const today = todayISO();
  return db.select().from(routineLogs).where(eq(routineLogs.routineId, routineId)).all().filter((l)=>l.date===today);
}
export async function getHabitsLite() { return db.select({ id: habits.id, name: habits.name }).from(habits).orderBy(asc(habits.name)).all(); }
