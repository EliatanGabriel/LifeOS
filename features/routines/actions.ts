"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { routines, routineItems, routineLogs, habitLogs } from "@/db/schema";
import { uid, todayISO } from "@/lib/utils";
import { routineItemSchema, routineSchema } from "./schemas";

export type ActionResult = { ok:true }|{ok:false;error:string};
function revalidate(id?:string){ revalidatePath("/routines"); revalidatePath("/dashboard"); if(id) revalidatePath(`/routines/${id}`); }

export async function createRoutineAction(formData: FormData): Promise<ActionResult> {
  const p = routineSchema.safeParse({ name:String(formData.get("name")??""), description:String(formData.get("description")??""), period:String(formData.get("period")??"custom"), isActive: String(formData.get("isActive") ?? "true") });
  if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now = new Date().toISOString();
  db.insert(routines).values({ id:uid(), name:p.data.name, description:p.data.description||null, period:p.data.period, isActive:p.data.isActive, createdAt:now, updatedAt:now }).run();
  revalidate(); return {ok:true};
}
export async function updateRoutineAction(formData: FormData): Promise<ActionResult> {
  const id=String(formData.get("id")??""); if(!id) return {ok:false,error:"Rotina inválida."};
  const p = routineSchema.safeParse({ name:String(formData.get("name")??""), description:String(formData.get("description")??""), period:String(formData.get("period")??"custom"), isActive: String(formData.get("isActive") ?? "true") });
  if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  db.update(routines).set({ name:p.data.name, description:p.data.description||null, period:p.data.period, isActive:p.data.isActive, updatedAt:new Date().toISOString() }).where(eq(routines.id,id)).run();
  revalidate(id); return {ok:true};
}
export async function deleteRoutineAction(id:string): Promise<ActionResult> { db.delete(routines).where(eq(routines.id,id)).run(); revalidate(); return {ok:true}; }

export async function addRoutineItemAction(formData: FormData): Promise<ActionResult> {
  const p = routineItemSchema.safeParse({ routineId:String(formData.get("routineId")??""), title:String(formData.get("title")??""), durationMinutes:String(formData.get("durationMinutes")??""), timeOfDay:String(formData.get("timeOfDay")??""), habitId:String(formData.get("habitId")??"") });
  if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const count = db.select().from(routineItems).where(eq(routineItems.routineId, p.data.routineId)).all().length;
  db.insert(routineItems).values({ id:uid(), routineId:p.data.routineId, title:p.data.title, durationMinutes: p.data.durationMinutes === "" || p.data.durationMinutes === undefined ? null : Number(p.data.durationMinutes), timeOfDay:p.data.timeOfDay||null, order:count, habitId:p.data.habitId||null, createdAt:new Date().toISOString() }).run();
  revalidate(p.data.routineId); return {ok:true};
}
export async function deleteRoutineItemAction(id:string): Promise<ActionResult> { const item=db.select().from(routineItems).where(eq(routineItems.id,id)).get(); db.delete(routineItems).where(eq(routineItems.id,id)).run(); if(item) revalidate(item.routineId); return {ok:true}; }
export async function moveRoutineItemAction(id:string, dir:"up"|"down"): Promise<ActionResult> {
  const item = db.select().from(routineItems).where(eq(routineItems.id,id)).get(); if(!item) return {ok:false,error:"Item não encontrado."};
  const siblings = db.select().from(routineItems).where(eq(routineItems.routineId,item.routineId)).all().sort((a,b)=>a.order-b.order);
  const idx = siblings.findIndex((s)=>s.id===id); const swapWith = dir==="up"? idx-1 : idx+1; if(swapWith<0 || swapWith>=siblings.length) return {ok:true};
  const other = siblings[swapWith];
  db.update(routineItems).set({ order: other.order }).where(eq(routineItems.id, item.id)).run();
  db.update(routineItems).set({ order: item.order }).where(eq(routineItems.id, other.id)).run();
  revalidate(item.routineId); return {ok:true};
}
export async function toggleRoutineItemDoneAction(routineId:string, itemId:string): Promise<ActionResult> {
  const today = todayISO();
  const existing = db.select().from(routineLogs).where(and(eq(routineLogs.routineId,routineId), eq(routineLogs.itemId,itemId))).all().find((l)=>l.date===today);
  if (existing) db.delete(routineLogs).where(eq(routineLogs.id, existing.id)).run();
  else {
    db.insert(routineLogs).values({ id:uid(), routineId, itemId, date: today, done:true, createdAt:new Date().toISOString() }).run();
    // optional habit integration: if routine item linked to habit, log habit too
    const item = db.select().from(routineItems).where(eq(routineItems.id,itemId)).get();
    if (item?.habitId) {
      const hlog = db.select().from(habitLogs).where(and(eq(habitLogs.habitId,item.habitId), eq(habitLogs.date,today))).get();
      if (!hlog) db.insert(habitLogs).values({ id:uid(), habitId:item.habitId, date:today, done:true, note:"Concluído via rotina", createdAt:new Date().toISOString() }).run();
    }
  }
  revalidate(routineId); revalidatePath("/habits"); revalidatePath("/dashboard"); return {ok:true};
}
export async function duplicateRoutineAction(id:string): Promise<ActionResult> {
  const r = db.select().from(routines).where(eq(routines.id,id)).get(); if(!r) return {ok:false,error:"Rotina não encontrada."};
  const items = db.select().from(routineItems).where(eq(routineItems.routineId,id)).all();
  const now = new Date().toISOString(); const newId = uid();
  db.insert(routines).values({ ...r, id:newId, name:`${r.name} (cópia)`, createdAt:now, updatedAt:now }).run();
  for (const it of items) db.insert(routineItems).values({ ...it, id:uid(), routineId:newId, createdAt:now }).run();
  revalidate(); return {ok:true};
}
