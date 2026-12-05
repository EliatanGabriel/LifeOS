"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { reminders } from "@/db/schema";
import { uid } from "@/lib/utils";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function rev() {
  revalidatePath("/notifications");
  revalidatePath("/reminders");
  revalidatePath("/dashboard");
}

const reminderSchema = z.object({
  title: z.string().trim().min(1, "Título é obrigatório.").max(300),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  remindAt: z.string().min(1, "Data/hora é obrigatória."),
  href: z.string().max(500).optional().or(z.literal("")),
  sourceType: z.string().max(60).optional().or(z.literal("")),
  sourceId: z.string().max(120).optional().or(z.literal("")),
});

export async function createReminderAction(input: z.input<typeof reminderSchema>): Promise<ActionResult> {
  const p = reminderSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Dados inválidos." };
  // normaliza data/hora; sem hora, usa 09:00
  let remindAt = p.data.remindAt;
  if (remindAt.length === 10) remindAt = `${remindAt}T09:00:00`;
  const d = new Date(remindAt);
  if (Number.isNaN(d.getTime())) return { ok: false, error: "Data/hora inválida." };
  const now = new Date().toISOString();
  const id = uid();
  db.insert(reminders).values({
    id, title: p.data.title, note: p.data.note || null, remindAt: d.toISOString(),
    status: "pending", href: p.data.href || null, sourceType: p.data.sourceType || null, sourceId: p.data.sourceId || null,
    createdAt: now, updatedAt: now,
  }).run();
  rev();
  return { ok: true, id };
}

export async function updateReminderAction(id: string, input: Partial<z.input<typeof reminderSchema>>): Promise<ActionResult> {
  const existing = db.select().from(reminders).where(eq(reminders.id, id)).get();
  if (!existing) return { ok: false, error: "Lembrete não encontrado." };
  const p = reminderSchema.partial().safeParse(input);
  if (!p.success) return { ok: false, error: "Dados inválidos." };
  let remindAt = p.data.remindAt ?? existing.remindAt;
  if (remindAt.length === 10) remindAt = `${remindAt}T09:00:00`;
  const d = new Date(remindAt);
  if (Number.isNaN(d.getTime())) return { ok: false, error: "Data/hora inválida." };
  db.update(reminders).set({
    title: p.data.title ?? existing.title,
    note: p.data.note !== undefined ? (p.data.note || null) : existing.note,
    remindAt: d.toISOString(),
    href: p.data.href !== undefined ? (p.data.href || null) : existing.href,
    updatedAt: new Date().toISOString(),
  }).where(eq(reminders.id, id)).run();
  rev();
  return { ok: true, id };
}

export async function setReminderStatusAction(id: string, status: "pending" | "fired" | "done" | "cancelled"): Promise<ActionResult> {
  db.update(reminders).set({ status, updatedAt: new Date().toISOString() }).where(eq(reminders.id, id)).run();
  rev();
  return { ok: true };
}

export async function deleteReminderAction(id: string): Promise<ActionResult> {
  db.delete(reminders).where(eq(reminders.id, id)).run();
  rev();
  return { ok: true };
}
