"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { habits, habitLogs } from "@/db/schema";
import { uid, todayISO } from "@/lib/utils";
import { recordWheelScoreChanges } from "@/features/wheel/actions";
import { emitEvent } from "@/features/automations/engine";
import { habitSchema } from "./schemas";

export type ActionResult = { ok:true }|{ok:false;error:string};
function revalidate(){ revalidatePath("/habits"); revalidatePath("/dashboard"); revalidatePath("/areas"); revalidatePath("/routines"); revalidatePath("/goals"); revalidatePath("/wheel"); void recordWheelScoreChanges(); }
function parse(fd: FormData){
  return habitSchema.safeParse({
    name:String(fd.get("name")??""), description:String(fd.get("description")??""), frequencyType:String(fd.get("frequencyType")??"daily"),
    daysOfWeek:String(fd.get("daysOfWeek")??""), timesPerPeriod:String(fd.get("timesPerPeriod")??"1"), timeOfDay:String(fd.get("timeOfDay")??""),
    startDate:String(fd.get("startDate")??""), categoryId:String(fd.get("categoryId")??""), areaId:String(fd.get("areaId")??""), goalId:String(fd.get("goalId")??""),
    consistencyTarget:String(fd.get("consistencyTarget")??"80"), status:String(fd.get("status")??"active"),
  });
}
function vals(d: {name:string;description?:string;frequencyType:'daily'|'specific_days'|'times_per_week'|'times_per_month';daysOfWeek?:string;timesPerPeriod:number;timeOfDay?:string;startDate?:string;categoryId?:string;areaId?:string;goalId?:string;consistencyTarget:number;status:'active'|'paused'|'archived'}, now:string){ return { name:d.name, description:d.description||null, frequencyType:d.frequencyType, daysOfWeek:d.daysOfWeek||null, timesPerPeriod:d.timesPerPeriod, timeOfDay:d.timeOfDay||null, startDate:d.startDate||null, categoryId:d.categoryId||null, areaId:d.areaId||null, goalId:d.goalId||null, consistencyTarget:d.consistencyTarget, status:d.status, updatedAt:now }; }

export async function createHabitAction(formData: FormData): Promise<ActionResult> {
  const p = parse(formData); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now = new Date().toISOString();
  db.insert(habits).values({ id:uid(), ...vals(p.data, now), createdAt: now }).run();
  revalidate(); return {ok:true};
}
export async function updateHabitAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id")??""); if(!id) return {ok:false,error:"Hábito inválido."};
  const p = parse(formData); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  db.update(habits).set(vals(p.data, new Date().toISOString())).where(eq(habits.id,id)).run();
  revalidate(); return {ok:true};
}
export async function deleteHabitAction(id:string): Promise<ActionResult> { db.delete(habits).where(eq(habits.id,id)).run(); revalidate(); return {ok:true}; }
export async function toggleHabitStatusAction(id:string): Promise<ActionResult> {
  const h = db.select().from(habits).where(eq(habits.id,id)).get(); if(!h) return {ok:false,error:"Hábito não encontrado."};
  db.update(habits).set({ status: h.status === "paused" ? "active" : "paused", updatedAt:new Date().toISOString() }).where(eq(habits.id,id)).run();
  revalidate(); return {ok:true};
}
export async function logHabitAction(formData: FormData): Promise<ActionResult> {
  const habitId = String(formData.get("habitId")??""); const date = String(formData.get("date")??"") || todayISO(); const note = String(formData.get("note")??"");
  if(!habitId) return {ok:false,error:"Hábito inválido."};
  const existing = db.select().from(habitLogs).where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.date, date))).get();
  if (existing) {
    db.delete(habitLogs).where(eq(habitLogs.id, existing.id)).run(); // toggle off
  } else {
    db.insert(habitLogs).values({ id:uid(), habitId, date, done:true, note: note||null, createdAt:new Date().toISOString() }).run();
    const h = db.select().from(habits).where(eq(habits.id, habitId)).get();
    emitEvent("habit.completed", { sourceType:"habit", sourceId:habitId, title: h?.name ?? "Hábito", href:"/habits", date, categoryId: h?.categoryId ?? null });
  }
  revalidate(); return {ok:true};
}
