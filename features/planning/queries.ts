import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { weeklyPlans, monthlyPlans, yearlyPlans, wheelAssessments, wheelScores } from "@/db/schema";

export async function getWeeklyPlans() { return db.select().from(weeklyPlans).orderBy(desc(weeklyPlans.weekStart)).all(); }
export async function getMonthlyPlans() { return db.select().from(monthlyPlans).orderBy(desc(monthlyPlans.month)).all(); }
export async function getYearlyPlans() { return db.select().from(yearlyPlans).orderBy(desc(yearlyPlans.year)).all(); }
export async function getWheelAssessments() { return db.select().from(wheelAssessments).orderBy(desc(wheelAssessments.date), desc(wheelAssessments.createdAt)).all(); }
export async function getWheelScores(assessmentId: string) { return db.select().from(wheelScores).where(eq(wheelScores.assessmentId, assessmentId)).all(); }
export async function getLatestWheel() {
  const a = db.select().from(wheelAssessments).orderBy(desc(wheelAssessments.date), desc(wheelAssessments.createdAt)).get();
  if (!a) return null;
  const scores = getWheelScores(a.id);
  return { assessment: a, scores: await scores };
}
