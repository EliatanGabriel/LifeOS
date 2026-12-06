import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const weeklyPlans = sqliteTable("weekly_plans", {
  id: text("id").primaryKey(),
  weekStart: text("week_start").notNull(), // YYYY-MM-DD (monday)
  priorities: text("priorities"), // legado: texto livre; novo formato: JSON PriorityItem[]
  goalsText: text("goals_text"),
  wins: text("wins"),
  pending: text("pending"),
  lessons: text("lessons"),
  // Foco da semana
  mainObjective: text("main_objective"),
  desiredResult: text("desired_result"),
  goalIds: text("goal_ids"), // JSON string[] — metas prioritárias vinculadas
  projectIds: text("project_ids"), // JSON string[] — projetos prioritários vinculados
  // Revisão da semana (campo extra além dos legados wins/pending/lessons)
  reviewReflection: text("review_reflection"),
  // Próxima semana
  nextWeekContinue: text("next_week_continue"),
  nextWeekReorganize: text("next_week_reorganize"),
  nextWeekPriorities: text("next_week_priorities"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const monthlyPlans = sqliteTable("monthly_plans", {
  id: text("id").primaryKey(),
  month: text("month").notNull(), // YYYY-MM
  objectives: text("objectives"),
  priorities: text("priorities"), // legado: texto livre; novo formato: JSON PriorityItem[]
  wins: text("wins"),
  review: text("review"),
  // Objetivos do mês vinculados a metas existentes
  goalIds: text("goal_ids"), // JSON string[]
  // Avaliação mensal (campo extra além de review)
  whatWorked: text("what_worked"),
  whatToImprove: text("what_to_improve"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const yearlyPlans = sqliteTable("yearly_plans", {
  id: text("id").primaryKey(),
  year: integer("year").notNull(),
  // Visão do ano
  vision: text("vision"), // tema ou direção principal
  whatToBuild: text("what_to_build"), // o que desejo construir
  keyResult: text("key_result"), // resultado mais importante
  priorities: text("priorities"), // legado preservado; não é mais editado na UI nova
  wins: text("wins"), // revisão anual: principais conquistas
  review: text("review"), // revisão anual: avaliação geral do ano
  // Grandes objetivos
  objectives: text("objectives"), // JSON ObjectiveItem[]
  // Marcos do ano
  milestones: text("milestones"), // JSON MilestoneItem[]
  // Revisão anual (campos extras além de wins/review)
  difficulties: text("difficulties"),
  lessons: text("lessons"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const wheelAssessments = sqliteTable("wheel_assessments", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const wheelScores = sqliteTable("wheel_scores", {
  id: text("id").primaryKey(),
  assessmentId: text("assessment_id").notNull().references(() => wheelAssessments.id, { onDelete: "cascade" }),
  areaId: text("area_id").notNull(),
  areaName: text("area_name").notNull(),
  score: integer("score").notNull(),
});
