import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { tasks } from "./tasks";

/** Registro de tempo dedicado (sessões de foco e manuais). Não altera tarefas/projetos. */
export const timeEntries = sqliteTable("time_entries", {
  id: text("id").primaryKey(),
  taskId: text("task_id").references(() => tasks.id, { onDelete: "set null" }),
  projectId: text("project_id"), // vínculo com projeto (consistente com tasks.projectId / projects.goalId; sem FK rígida)
  categoryId: text("category_id"), // categoria (taskCategories)
  title: text("title").notNull(),
  notes: text("notes"),
  durationSec: integer("duration_sec").notNull().default(0),
  startedAt: text("started_at"), // ISO
  endedAt: text("ended_at"), // ISO
  date: text("date").notNull(), // YYYY-MM-DD
  kind: text("kind", { enum: ["focus", "manual"] }).notNull().default("focus"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
