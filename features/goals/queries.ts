import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { goals, goalMilestones, goalUpdates, areas, projects, tasks } from "@/db/schema";

export async function getGoals() {
  return db.select({ goal: goals, areaName: areas.name, areaColor: areas.color })
    .from(goals).leftJoin(areas, eq(goals.areaId, areas.id))
    .orderBy(desc(goals.createdAt)).all();
}
export async function getGoalById(id: string) {
  return db.select({ goal: goals, areaName: areas.name, areaColor: areas.color })
    .from(goals).leftJoin(areas, eq(goals.areaId, areas.id)).where(eq(goals.id, id)).get();
}
export async function getGoalMilestones(goalId: string) {
  return db.select().from(goalMilestones).where(eq(goalMilestones.goalId, goalId)).orderBy(asc(goalMilestones.order), asc(goalMilestones.createdAt)).all();
}
export async function getGoalUpdates(goalId: string) {
  return db.select().from(goalUpdates).where(eq(goalUpdates.goalId, goalId)).orderBy(desc(goalUpdates.createdAt)).all();
}
export async function getAreasLite() {
  return db.select({ id: areas.id, name: areas.name, color: areas.color, icon: areas.icon }).from(areas).orderBy(asc(areas.name)).all();
}
export async function getProjectsForGoal(goalId: string) {
  return db.select().from(projects).where(eq(projects.goalId, goalId)).orderBy(desc(projects.createdAt)).all();
}
export async function getTasksForGoal(goalId: string) {
  return db.select().from(tasks).where(and(eq(tasks.goalId, goalId), isNull(tasks.deletedAt))).orderBy(desc(tasks.createdAt)).all();
}
