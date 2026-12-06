import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { areas } from "./areas";

export const taskCategories = sqliteTable("task_categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#64748b"),
  icon: text("icon").notNull().default("Tag"),
  description: text("description"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status", { enum: ["todo", "doing", "done"] })
    .notNull()
    .default("todo"),
  priority: text("priority", { enum: ["low", "medium", "high", "urgent"] })
    .notNull()
    .default("medium"),
  dueDate: text("due_date"),
  dueTime: text("due_time"),
  areaId: text("area_id").references(() => areas.id, { onDelete: "set null" }),
  categoryId: text("category_id").references(() => taskCategories.id, {
    onDelete: "set null",
  }),
  projectId: text("project_id"),
  goalId: text("goal_id"),
  recurrence: text("recurrence", { enum: ["none", "daily", "weekly", "monthly", "custom"] })
    .notNull()
    .default("none"),
  // recorrência personalizada: repetir a cada N dias (usado quando recurrence='custom')
  recurrenceIntervalDays: integer("recurrence_interval_days"),
  // estimativa de duração em minutos
  estimateMinutes: integer("estimate_minutes"),
  reminderAt: text("reminder_at"),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  deletedAt: text("deleted_at"),
});

export const taskSubitems = sqliteTable("task_subitems", {
  id: text("id").primaryKey(),
  taskId: text("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  done: integer("done", { mode: "boolean" }).notNull().default(false),
  order: integer("order").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
