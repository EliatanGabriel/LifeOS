import { sql } from "drizzle-orm";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const inboxItems = sqliteTable("inbox_items", {
  id: text("id").primaryKey(),
  content: text("content").notNull(),
  type: text("type", { enum: ["idea", "task", "note", "reminder"] }).notNull().default("idea"),
  status: text("status", { enum: ["inbox", "done", "archived"] }).notNull().default("inbox"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});
