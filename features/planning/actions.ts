"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { weeklyPlans, monthlyPlans, yearlyPlans, wheelAssessments, wheelScores } from "@/db/schema";
import { uid } from "@/lib/utils";
import { monthlyPlanSchema, weeklyPlanSchema, wheelSchema, yearlyPlanSchema } from "./schemas";

export type ActionResult={ok:true}|{ok:false;error:string};
function rev(){ revalidatePath("/planning"); revalidatePath("/wheel"); revalidatePath("/dashboard"); revalidatePath("/areas"); }

export async function saveWeeklyPlanAction(formData: FormData): Promise<ActionResult> {
  const p = weeklyPlanSchema.safeParse(Object.fromEntries(formData)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const existing = db.select().from(weeklyPlans).where(eq(weeklyPlans.weekStart, p.data.weekStart)).get();
  const now = new Date().toISOString();
  const payload = { weekStart:p.data.weekStart, priorities:p.data.priorities||null, goalsText:p.data.goalsText||null, wins:p.data.wins||null, pending:p.data.pending||null, lessons:p.data.lessons||null, updatedAt:now };
  if(existing) db.update(weeklyPlans).set(payload).where(eq(weeklyPlans.id,existing.id)).run();
  else db.insert(weeklyPlans).values({ id:uid(), ...payload, createdAt:now }).run();
  rev(); return {ok:true};
}
export async function saveMonthlyPlanAction(formData: FormData): Promise<ActionResult> {
  const p = monthlyPlanSchema.safeParse(Object.fromEntries(formData)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const existing = db.select().from(monthlyPlans).where(eq(monthlyPlans.month, p.data.month)).get();
  const now = new Date().toISOString();
  const payload = { month:p.data.month, objectives:p.data.objectives||null, priorities:p.data.priorities||null, wins:p.data.wins||null, review:p.data.review||null, updatedAt:now };
  if(existing) db.update(monthlyPlans).set(payload).where(eq(monthlyPlans.id,existing.id)).run();
  else db.insert(monthlyPlans).values({ id:uid(), ...payload, createdAt:now }).run();
  rev(); return {ok:true};
}
export async function saveYearlyPlanAction(formData: FormData): Promise<ActionResult> {
  const p = yearlyPlanSchema.safeParse(Object.fromEntries(formData)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const existing = db.select().from(yearlyPlans).where(eq(yearlyPlans.year, p.data.year)).get();
  const now = new Date().toISOString();
  const payload = { year:p.data.year, vision:p.data.vision||null, priorities:p.data.priorities||null, wins:p.data.wins||null, review:p.data.review||null, updatedAt:now };
  if(existing) db.update(yearlyPlans).set(payload).where(eq(yearlyPlans.id,existing.id)).run();
  else db.insert(yearlyPlans).values({ id:uid(), ...payload, createdAt:now }).run();
  rev(); return {ok:true};
}
export async function saveWheelAssessmentAction(formData: FormData): Promise<ActionResult> {
  const p = wheelSchema.safeParse(Object.fromEntries(formData)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  let scores: {areaId:string; areaName:string; score:number}[] = [];
  try { scores = JSON.parse(p.data.scores); } catch { return {ok:false,error:"Avaliação inválida."}; }
  if(!Array.isArray(scores) || scores.length===0) return {ok:false,error:"Adicione notas para as áreas."};
  const now = new Date().toISOString();
  const id = uid();
  db.insert(wheelAssessments).values({ id, date:p.data.date, notes:p.data.notes||null, createdAt:now }).run();
  for (const s of scores) db.insert(wheelScores).values({ id:uid(), assessmentId:id, areaId:s.areaId, areaName:s.areaName, score: Math.max(1, Math.min(10, Math.round(Number(s.score)||1))) }).run();
  rev(); return {ok:true};
}
export async function deleteWheelAssessmentAction(id:string): Promise<ActionResult> { db.delete(wheelAssessments).where(eq(wheelAssessments.id,id)).run(); rev(); return {ok:true}; }
