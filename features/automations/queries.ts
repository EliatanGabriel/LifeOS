import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { automations, automationRuns } from "@/db/schema";

export type AutomationRow = typeof automations.$inferSelect;
export type AutomationRunRow = typeof automationRuns.$inferSelect;

export async function getAutomations(): Promise<AutomationRow[]> {
  return db.select().from(automations).orderBy(desc(automations.createdAt)).all();
}

export async function getAutomationById(id: string): Promise<AutomationRow | undefined> {
  return db.select().from(automations).where(eq(automations.id, id)).get();
}

export async function getAutomationRuns(automationId?: string, limit = 100): Promise<AutomationRunRow[]> {
  return db.select().from(automationRuns)
    .where(automationId ? eq(automationRuns.automationId, automationId) : undefined)
    .orderBy(desc(automationRuns.startedAt)).limit(limit).all();
}

export async function getAutomationStats(): Promise<{ total: number; enabled: number; runs: number; failed: number }> {
  const total = Number(db.select({ c: sql<number>`count(*)` }).from(automations).get()?.c ?? 0);
  const enabled = Number(db.select({ c: sql<number>`count(*)` }).from(automations).where(eq(automations.enabled, true)).get()?.c ?? 0);
  const runs = Number(db.select({ c: sql<number>`count(*)` }).from(automationRuns).get()?.c ?? 0);
  const failed = Number(db.select({ c: sql<number>`count(*)` }).from(automationRuns).where(eq(automationRuns.status, "failed")).get()?.c ?? 0);
  return { total, enabled, runs, failed };
}

export async function getAchievements(limit = 50) {
  const { achievements } = await import("@/db/schema");
  return db.select().from(achievements).orderBy(desc(achievements.achievedAt)).limit(limit).all();
}
