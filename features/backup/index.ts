import { db } from "@/db";
import { backups } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { uid } from "@/lib/utils";

export type BackupRow = typeof backups.$inferSelect;

export async function getBackups(limit = 50): Promise<BackupRow[]> {
  return db.select().from(backups).orderBy(desc(backups.createdAt)).limit(limit).all();
}

export async function getLastBackup(): Promise<BackupRow | undefined> {
  return db.select().from(backups).where(eq(backups.status, "ok")).orderBy(desc(backups.createdAt)).get();
}

export function recordBackup(row: Omit<BackupRow, "id" | "createdAt">): string {
  const id = uid();
  db.insert(backups).values({ id, createdAt: new Date().toISOString(), ...row }).run();
  return id;
}
