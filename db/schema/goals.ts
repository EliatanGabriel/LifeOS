import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { areas } from "./areas";

export const goals = sqliteTable("goals", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  motivation: text("motivation"),
  horizon: text("horizon", { enum: ["short", "medium", "long"] }).notNull().default("short"),
  areaId: text("area_id").references(() => areas.id, { onDelete: "set null" }),
  priority: text("priority", { enum: ["low", "medium", "high", "urgent"] }).notNull().default("medium"),
  status: text("status", { enum: ["active", "paused", "done", "archived"] }).notNull().default("active"),
  startDate: text("start_date"),
  targetDate: text("target_date"),
  // Tipos de meta. Coluna text sem CHECK; compatível com registros antigos. Default "boolean" preservado.
  //   "completion" = Conclusão (Sim/Não) | "numeric" = Mensurável (Valor) | "boolean" = Progresso (%)
  metricType: text("metric_type", { enum: ["boolean", "numeric", "completion"] }).notNull().default("boolean"),
  unit: text("unit"),
  startValue: real("start_value").notNull().default(0),
  targetValue: real("target_value").notNull().default(100),
  currentValue: real("current_value").notNull().default(0),
  progressPercent: integer("progress_percent").notNull().default(0),
  archivedAt: text("archived_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const goalMilestones = sqliteTable("goal_milestones", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  dueDate: text("due_date"),
  doneAt: text("done_at"),
  order: integer("order").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const goalUpdates = sqliteTable("goal_updates", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
  note: text("note"),
  progressPercent: integer("progress_percent").notNull().default(0),
  currentValue: real("current_value"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
