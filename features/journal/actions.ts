"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { journalEntries } from "@/db/schema";
import { uid, todayISO } from "@/lib/utils";
import { z } from "zod";
import { MOODS } from "./constants";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };
function rev() { revalidatePath("/journal"); revalidatePath("/dashboard"); revalidatePath("/search"); revalidatePath("/calendar"); revalidatePath("/knowledge"); }


const schema = z.object({
  date: z.string().min(1),
  title: z.string().trim().max(200).optional().or(z.literal("")),
  content: z.string().max(100_000).optional(),
  mood: z.enum(MOODS).optional().or(z.literal("")),
});

export async function createJournalEntryAction(formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    date: String(formData.get("date") ?? todayISO()),
    title: String(formData.get("title") ?? ""),
    content: String(formData.get("content") ?? ""),
    mood: String(formData.get("mood") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const id = uid(); const now = new Date().toISOString();
  db.insert(journalEntries).values({ id, date: parsed.data.date, title: parsed.data.title || null, content: parsed.data.content ?? "", mood: parsed.data.mood || null, createdAt: now, updatedAt: now }).run();
  rev(); return { ok: true, id };
}

export async function updateJournalEntryAction(id: string, data: { date?: string; title?: string | null; content?: string; mood?: string | null; isFavorite?: boolean }): Promise<ActionResult> {
  const j = db.select().from(journalEntries).where(eq(journalEntries.id, id)).get(); if (!j) return { ok: false, error: "Entrada não encontrada." };
  db.update(journalEntries).set({
    ...(data.date !== undefined ? { date: data.date } : {}),
    ...(data.title !== undefined ? { title: data.title || null } : {}),
    ...(data.content !== undefined ? { content: data.content } : {}),
    ...(data.mood !== undefined ? { mood: data.mood || null } : {}),
    ...(data.isFavorite !== undefined ? { isFavorite: data.isFavorite } : {}),
    updatedAt: new Date().toISOString(),
  }).where(eq(journalEntries.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleJournalFavoriteAction(id: string): Promise<ActionResult> {
  const j = db.select().from(journalEntries).where(eq(journalEntries.id, id)).get(); if (!j) return { ok: false, error: "Entrada não encontrada." };
  db.update(journalEntries).set({ isFavorite: !j.isFavorite, updatedAt: new Date().toISOString() }).where(eq(journalEntries.id, id)).run();
  rev(); return { ok: true };
}

export async function deleteJournalEntryAction(id: string): Promise<ActionResult> {
  db.delete(journalEntries).where(eq(journalEntries.id, id)).run(); rev(); return { ok: true };
}
