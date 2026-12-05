"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { calendarEvents } from "@/db/schema";
import { uid } from "@/lib/utils";
import { eventSchema } from "./schemas";
export type ActionResult = { ok:true } | { ok:false; error:string };
function revalidate(){ revalidatePath("/calendar"); revalidatePath("/dashboard"); }
export async function createEventAction(formData: FormData): Promise<ActionResult> {
  const parsed = eventSchema.safeParse({ title:String(formData.get("title")??""), description:String(formData.get("description")??""), date:String(formData.get("date")??""), startTime:String(formData.get("startTime")??""), endTime:String(formData.get("endTime")??""), categoryId:String(formData.get("categoryId")??"") });
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const now = new Date().toISOString();
  db.insert(calendarEvents).values({ id:uid(), title:parsed.data.title, description:parsed.data.description||null, date:parsed.data.date, startTime:parsed.data.startTime||null, endTime:parsed.data.endTime||null, categoryId:parsed.data.categoryId||null, createdAt:now, updatedAt:now }).run();
  revalidate(); return { ok:true };
}
export async function updateEventAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const parsed = eventSchema.safeParse({ title:String(formData.get("title")??""), description:String(formData.get("description")??""), date:String(formData.get("date")??""), startTime:String(formData.get("startTime")??""), endTime:String(formData.get("endTime")??""), categoryId:String(formData.get("categoryId")??"") });
  if (!id) return { ok:false, error:"Evento inválido." };
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  db.update(calendarEvents).set({ title:parsed.data.title, description:parsed.data.description||null, date:parsed.data.date, startTime:parsed.data.startTime||null, endTime:parsed.data.endTime||null, categoryId:parsed.data.categoryId||null, updatedAt:new Date().toISOString() }).where(eq(calendarEvents.id,id)).run();
  revalidate(); return { ok:true };
}
export async function deleteEventAction(id:string): Promise<ActionResult> { db.delete(calendarEvents).where(eq(calendarEvents.id,id)).run(); revalidate(); return { ok:true }; }
