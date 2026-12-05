import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { areas } from "./areas";
import { goals } from "./goals";
import { taskCategories } from "./tasks";

export const habits = sqliteTable("habits", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  frequencyType: text("frequency_type", { enum: ["daily", "specific_days", "times_per_week", "times_per_month"] }).notNull().default("daily"),
  daysOfWeek: text("days_of_week"), // JSON number[] 0=Sun..6=Sat
  timesPerPeriod: integer("times_per_period").notNull().default(1),
  timeOfDay: text("time_of_day"),
  startDate: text("start_date"),
  categoryId: text("category_id").references(() => taskCategories.id, { onDelete: "set null" }),
  areaId: text("area_id").references(() => areas.id, { onDelete: "set null" }),
  goalId: text("goal_id").references(() => goals.id, { onDelete: "set null" }),
  consistencyTarget: integer("consistency_target").notNull().default(80),
  status: text("status", { enum: ["active", "paused", "archived"] }).notNull().default("active"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const habitLogs = sqliteTable("habit_logs", {
  id: text("id").primaryKey(),
  habitId: text("habit_id").notNull().references(() => habits.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  done: integer("done", { mode: "boolean" }).notNull().default(true),
  note: text("note"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
