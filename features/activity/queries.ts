import { desc } from "drizzle-orm";
import { db } from "@/db";
import { activityLog } from "@/db/schema";

export type ActivityRow = typeof activityLog.$inferSelect;

export async function getRecentActivity(limit = 20): Promise<ActivityRow[]> {
  return db.select().from(activityLog).orderBy(desc(activityLog.createdAt)).limit(limit).all();
}
