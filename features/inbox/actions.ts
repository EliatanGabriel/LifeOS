"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { inboxItems, tasks, projects, notes } from "@/db/schema";
import { uid } from "@/lib/utils";
import { inboxSchema } from "./schemas";

export type ActionResult = { ok: true } | { ok: false; error: string };
function revalidate(){ revalidatePath("/inbox"); revalidatePath("/tasks"); revalidatePath("/projects"); revalidatePath("/dashboard"); revalidatePath("/notes"); }

export async function createInboxItemAction(formData: FormData): Promise<ActionResult> {
  const parsed = inboxSchema.safeParse({ content: String(formData.get("content") ?? ""), type: String(formData.get("type") ?? "idea") });
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const now = new Date().toISOString();
  db.insert(inboxItems).values({ id: uid(), content: parsed.data.content, type: parsed.data.type, status: "inbox", createdAt: now, updatedAt: now }).run();
  revalidate(); return { ok:true };
}

export async function archiveInboxItemAction(id: string): Promise<ActionResult> {
  db.update(inboxItems).set({ status: "archived", updatedAt: new Date().toISOString() }).where(eq(inboxItems.id, id)).run();
  revalidate(); return { ok:true };
}
export async function deleteInboxItemAction(id: string): Promise<ActionResult> {
  db.delete(inboxItems).where(eq(inboxItems.id, id)).run();
  revalidate(); return { ok:true };
}
export async function convertInboxToTaskAction(id: string): Promise<ActionResult> {
  const item = db.select().from(inboxItems).where(eq(inboxItems.id, id)).get();
  if (!item) return { ok:false, error:"Item não encontrado." };
  const now = new Date().toISOString();
  db.insert(tasks).values({ id: uid(), title: item.content, status: "todo", priority: "medium", recurrence: "none", createdAt: now, updatedAt: now }).run();
  db.update(inboxItems).set({ status: "archived", updatedAt: now }).where(eq(inboxItems.id, id)).run();
  revalidate(); return { ok:true };
}
export async function convertInboxToProjectAction(id: string): Promise<ActionResult> {
  const item = db.select().from(inboxItems).where(eq(inboxItems.id, id)).get();
  if (!item) return { ok:false, error:"Item não encontrado." };
  const now = new Date().toISOString();
  db.insert(projects).values({ id: uid(), name: item.content, status: "active", priority: "medium", createdAt: now, updatedAt: now }).run();
  db.update(inboxItems).set({ status: "archived", updatedAt: now }).where(eq(inboxItems.id, id)).run();
  revalidate(); return { ok:true };
}
export async function convertInboxToNoteAction(id: string): Promise<ActionResult> {
  const item = db.select().from(inboxItems).where(eq(inboxItems.id, id)).get();
  if (!item) return { ok:false, error:"Item não encontrado." };
  const now = new Date().toISOString();
  db.insert(notes).values({ id: uid(), title: item.content.slice(0, 80), content: item.content, createdAt: now, updatedAt: now }).run();
  db.update(inboxItems).set({ status: "archived", updatedAt: now }).where(eq(inboxItems.id, id)).run();
  revalidate(); return { ok:true };
}
