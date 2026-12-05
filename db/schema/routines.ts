import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { habits } from "./habits";

export const routines = sqliteTable("routines", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  period: text("period", { enum: ["morning", "afternoon", "night", "study", "work", "weekend", "custom"] }).notNull().default("custom"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const routineItems = sqliteTable("routine_items", {
  id: text("id").primaryKey(),
  routineId: text("routine_id").notNull().references(() => routines.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  durationMinutes: integer("duration_minutes"),
  timeOfDay: text("time_of_day"),
  order: integer("order").notNull().default(0),
  habitId: text("habit_id").references(() => habits.id, { onDelete: "set null" }),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const routineLogs = sqliteTable("routine_logs", {
  id: text("id").primaryKey(),
  routineId: text("routine_id").notNull().references(() => routines.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  itemId: text("item_id").notNull().references(() => routineItems.id, { onDelete: "cascade" }),
  done: integer("done", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
