import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";

export type NotificationRow = typeof notifications.$inferSelect;

export async function getNotifications(opts?: { category?: string; read?: "all" | "read" | "unread"; limit?: number }): Promise<NotificationRow[]> {
  const conds = [];
  if (opts?.category) conds.push(eq(notifications.category, opts.category));
  if (opts?.read === "read") conds.push(isNotNull(notifications.readAt));
  if (opts?.read === "unread") conds.push(isNull(notifications.readAt));
  return db.select().from(notifications)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(notifications.createdAt))
    .limit(opts?.limit ?? 200).all();
}

export async function getUnreadCount(): Promise<number> {
  const row = db.select({ c: sql<number>`count(*)` }).from(notifications).where(isNull(notifications.readAt)).get();
  return Number(row?.c ?? 0);
}

export async function getNotificationCountsByCategory(): Promise<Record<string, number>> {
  const rows = db.select({ category: notifications.category, c: sql<number>`count(*)` }).from(notifications).groupBy(notifications.category).all();
  const out: Record<string, number> = {};
  for (const r of rows) out[r.category] = Number(r.c);
  return out;
}
