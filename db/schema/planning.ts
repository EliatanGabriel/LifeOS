import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const weeklyPlans = sqliteTable("weekly_plans", {
  id: text("id").primaryKey(),
  weekStart: text("week_start").notNull(), // YYYY-MM-DD (monday)
  priorities: text("priorities"),
  goalsText: text("goals_text"),
  wins: text("wins"),
  pending: text("pending"),
  lessons: text("lessons"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const monthlyPlans = sqliteTable("monthly_plans", {
  id: text("id").primaryKey(),
  month: text("month").notNull(), // YYYY-MM
  objectives: text("objectives"),
  priorities: text("priorities"),
  wins: text("wins"),
  review: text("review"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const yearlyPlans = sqliteTable("yearly_plans", {
  id: text("id").primaryKey(),
  year: integer("year").notNull(),
  vision: text("vision"),
  priorities: text("priorities"),
  wins: text("wins"),
  review: text("review"),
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
