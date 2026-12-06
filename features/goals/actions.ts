"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { goals, goalMilestones, goalUpdates, tasks, projects } from "@/db/schema";
import { uid } from "@/lib/utils";
import { emitEvent } from "@/features/automations/engine";
import { recordWheelScoreChanges } from "@/features/wheel/actions";
import { goalSchema, milestoneSchema } from "./schemas";

export type ActionResult = { ok:true }|{ok:false;error:string};
function revalidate(id?:string){ revalidatePath("/goals"); revalidatePath("/dashboard"); revalidatePath("/areas"); revalidatePath("/projects"); revalidatePath("/tasks"); revalidatePath("/wheel"); if(id) revalidatePath(`/goals/${id}`); void recordWheelScoreChanges(); }

function calcProgress(metricType:string,start:number,target:number,current:number,status:string){
  if (status === "done") return 100;
  if (metricType === "numeric") {
    const range = target - start;
    if (range === 0) return current >= target ? 100 : 0;
    const pct = Math.round(((current - start) / range) * 100);
    return Math.max(0, Math.min(100, pct));
  }
  return Math.max(0, Math.min(100, Math.round(current)));
}

export async function createGoalAction(formData: FormData): Promise<ActionResult> {
  const parsed = goalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data; const now = new Date().toISOString();
  const progress = calcProgress(d.metricType,d.startValue,d.targetValue,d.currentValue,d.status);
  db.insert(goals).values({ id:uid(), title:d.title, description:d.description||null, motivation:d.motivation||null, horizon:d.horizon, areaId:d.areaId||null, priority:d.priority, status:d.status, startDate:d.startDate||null, targetDate:d.targetDate||null, metricType:d.metricType, unit:d.unit||null, startValue:d.startValue, targetValue:d.targetValue, currentValue:d.currentValue, progressPercent:progress, createdAt:now, updatedAt:now }).run();
  revalidate(); return { ok:true };
}
export async function updateGoalAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id")??""); if(!id) return {ok:false,error:"Meta inválida."};
  const parsed = goalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data; const now = new Date().toISOString();
  const progress = calcProgress(d.metricType,d.startValue,d.targetValue,d.currentValue,d.status);
  const existing = db.select().from(goals).where(eq(goals.id,id)).get();
  db.update(goals).set({ title:d.title, description:d.description||null, motivation:d.motivation||null, horizon:d.horizon, areaId:d.areaId||null, priority:d.priority, status:d.status, startDate:d.startDate||null, targetDate:d.targetDate||null, metricType:d.metricType, unit:d.unit||null, startValue:d.startValue, targetValue:d.targetValue, currentValue:d.currentValue, progressPercent:progress, updatedAt:now }).where(eq(goals.id,id)).run();
  if (progress>=100 && existing && existing.progressPercent<100) emitEvent("goal.completed", { sourceType:"goal", sourceId:id, title:d.title, href:`/goals/${id}`, percent:100, status:"done" });
  revalidate(id); return { ok:true };
}
export async function deleteGoalAction(id:string): Promise<ActionResult> {
  db.delete(goals).where(eq(goals.id,id)).run();
  db.update(tasks).set({ goalId: null }).where(eq(tasks.goalId,id)).run();
  revalidate(); return { ok:true };
}
export async function addGoalMilestoneAction(formData: FormData): Promise<ActionResult> {
  const parsed = milestoneSchema.safeParse({ goalId:String(formData.get("goalId")??""), title:String(formData.get("title")??""), dueDate:String(formData.get("dueDate")??"") });
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const count = db.select().from(goalMilestones).where(eq(goalMilestones.goalId, parsed.data.goalId)).all().length;
  db.insert(goalMilestones).values({ id:uid(), goalId:parsed.data.goalId, title:parsed.data.title, dueDate:parsed.data.dueDate||null, order:count, createdAt:new Date().toISOString() }).run();
  revalidate(parsed.data.goalId); return { ok:true };
}
export async function toggleGoalMilestoneAction(id:string): Promise<ActionResult> {
  const m = db.select().from(goalMilestones).where(eq(goalMilestones.id,id)).get();
  if(!m) return {ok:false,error:"Marco não encontrado."};
  db.update(goalMilestones).set({ doneAt: m.doneAt ? null : new Date().toISOString() }).where(eq(goalMilestones.id,id)).run();
  revalidate(m.goalId); return { ok:true };
}
export async function deleteGoalMilestoneAction(id:string): Promise<ActionResult> {
  const m = db.select().from(goalMilestones).where(eq(goalMilestones.id,id)).get();
  db.delete(goalMilestones).where(eq(goalMilestones.id,id)).run();
  if(m) revalidate(m.goalId); return { ok:true };
}
export async function setTaskGoalAction(taskId: string, goalId: string | null): Promise<ActionResult> {
  if (!taskId) return { ok:false, error:"Tarefa inválida." };
  db.update(tasks).set({ goalId: goalId || null, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId)).run();
  revalidate(); revalidatePath("/my-day"); return { ok:true };
}
export async function setProjectGoalAction(projectId: string, goalId: string | null): Promise<ActionResult> {
  if (!projectId) return { ok:false, error:"Projeto inválido." };
  db.update(projects).set({ goalId: goalId || null, updatedAt: new Date().toISOString() }).where(eq(projects.id, projectId)).run();
  revalidate(); return { ok:true };
}
export async function createTaskFromGoalAction(goalId: string, title: string): Promise<ActionResult> {
  const t = title.trim(); if (!goalId || !t) return { ok:false, error:"Informe um título." };
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get(); if (!g) return { ok:false, error:"Meta não encontrada." };
  const now = new Date().toISOString();
  db.insert(tasks).values({ id: uid(), title: t, status: "todo", priority: g.priority, dueDate: null, goalId, createdAt: now, updatedAt: now }).run();
  revalidate(goalId); revalidatePath("/my-day"); return { ok:true };
}
export async function createProjectFromGoalAction(goalId: string, name: string): Promise<ActionResult> {
  const n = name.trim(); if (!goalId || !n) return { ok:false, error:"Informe um nome." };
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get(); if (!g) return { ok:false, error:"Meta não encontrada." };
  const now = new Date().toISOString();
  db.insert(projects).values({ id: uid(), name: n, status: "active", priority: g.priority, goalId, createdAt: now, updatedAt: now }).run();
  revalidate(goalId); return { ok:true };
}

export async function addGoalUpdateAction(formData: FormData): Promise<ActionResult> {
  const goalId = String(formData.get("goalId")??"");
  const note = String(formData.get("note")??"").trim();
  const currentValueRaw = String(formData.get("currentValue")??"");
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if(!g) return {ok:false,error:"Meta não encontrada."};
  const currentValue = currentValueRaw === "" ? g.currentValue : Number(currentValueRaw);
  const progress = calcProgress(g.metricType, g.startValue, g.targetValue, currentValue, g.status);
  const now = new Date().toISOString();
  db.insert(goalUpdates).values({ id:uid(), goalId, note: note||null, progressPercent:progress, currentValue, createdAt: now }).run();
  db.update(goals).set({ currentValue, progressPercent:progress, updatedAt: now, status: progress>=100 && g.status==="active" ? "done" : g.status }).where(eq(goals.id,goalId)).run();
  if (progress>=100 && g.progressPercent<100) emitEvent("goal.completed", { sourceType:"goal", sourceId:goalId, title:g.title, href:`/goals/${goalId}`, percent:100, status:"done" });
  revalidate(goalId); return { ok:true };
}
