import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { areas, goals, projects, tasks, habits } from "@/db/schema";

export async function getAreas() {
  return db.select().from(areas).orderBy(asc(areas.order), asc(areas.name)).all();
}
export async function getAreaById(id: string) {
  return db.select().from(areas).where(eq(areas.id, id)).get();
}
export async function getAreaStats(areaId: string) {
  const g = db.select().from(goals).where(eq(goals.areaId, areaId)).all();
  const p = db.select().from(projects).where(eq(projects.areaId, areaId)).all();
  const t = db.select().from(tasks).where(eq(tasks.areaId, areaId)).all().filter((x)=>!x.deletedAt);
  const h = db.select().from(habits).where(eq(habits.areaId, areaId)).all();
  const activeGoals = g.filter((x)=>x.status==="active").length;
  const doneGoals = g.filter((x)=>x.status==="done").length;
  const avgGoal = g.length ? Math.round(g.reduce((a,b)=>a+b.progressPercent,0)/g.length) : 0;
  const doneTasks = t.filter((x)=>x.status==="done").length;
  const taskProgress = t.length ? Math.round((doneTasks/t.length)*100) : 0;
  const progress = g.length ? avgGoal : (t.length ? taskProgress : 0);
  return { goals:g.length, activeGoals, doneGoals, projects:p.length, tasks:t.length, habits:h.length, progress };
}
export async function getAreaDetails(areaId: string) {
  const [goalRows, projectRows, taskRows, habitRows] = await Promise.all([
    Promise.resolve(db.select().from(goals).where(eq(goals.areaId, areaId)).all()),
    Promise.resolve(db.select().from(projects).where(eq(projects.areaId, areaId)).all()),
    Promise.resolve(db.select().from(tasks).where(eq(tasks.areaId, areaId)).all().filter((t)=>!t.deletedAt)),
    Promise.resolve(db.select().from(habits).where(eq(habits.areaId, areaId)).all()),
  ]);
  return { goals: goalRows, projects: projectRows, tasks: taskRows, habits: habitRows };
}
