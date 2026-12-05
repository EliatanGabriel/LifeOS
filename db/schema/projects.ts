import { sql } from "drizzle-orm";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { taskCategories } from "./tasks";
import { areas } from "./areas";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status", { enum: ["active", "paused", "done", "archived"] })
    .notNull()
    .default("active"),
  priority: text("priority", { enum: ["low", "medium", "high", "urgent"] })
    .notNull()
    .default("medium"),
  startDate: text("start_date"),
  dueDate: text("due_date"),
  categoryId: text("category_id").references(() => taskCategories.id, { onDelete: "set null" }),
  areaId: text("area_id").references(() => areas.id, { onDelete: "set null" }),
  goalId: text("goal_id"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});
