import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { calendarEvents, taskCategories } from "@/db/schema";
export async function getEvents() {
  return db.select({ event: calendarEvents, categoryName: taskCategories.name, categoryColor: taskCategories.color })
    .from(calendarEvents).leftJoin(taskCategories, eq(calendarEvents.categoryId, taskCategories.id))
    .orderBy(asc(calendarEvents.date), asc(calendarEvents.startTime)).all();
}
