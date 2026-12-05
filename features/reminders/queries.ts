import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reminders } from "@/db/schema";

export type ReminderRow = typeof reminders.$inferSelect;

export async function getReminders(opts?: { status?: ReminderRow["status"]; limit?: number }): Promise<ReminderRow[]> {
  return db.select().from(reminders)
    .where(opts?.status ? eq(reminders.status, opts.status) : undefined)
    .orderBy(asc(reminders.remindAt), desc(reminders.createdAt))
    .limit(opts?.limit ?? 200).all();
}

export async function getPendingReminders(limit = 50): Promise<ReminderRow[]> {
  return db.select().from(reminders).where(eq(reminders.status, "pending")).orderBy(asc(reminders.remindAt)).limit(limit).all();
}
