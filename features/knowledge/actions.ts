"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { knowledgePages, knowledgeCaptures, notes, documents, tasks } from "@/db/schema";
import { uid, todayISO } from "@/lib/utils";
import { z } from "zod";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function rev() {
  revalidatePath("/knowledge");
  revalidatePath("/knowledge-inbox");
  revalidatePath("/notes");
  revalidatePath("/documents");
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/search");
}

/* ---------- Knowledge Inbox (captura rápida) ---------- */

const captureTypes = ["idea", "thought", "link", "info", "learning", "reference", "note"] as const;
const captureSchema = z.object({
  content: z.string().trim().min(1, "Escreva algo.").max(4000),
  type: z.enum(captureTypes).default("idea"),
  url: z.string().trim().max(2000).optional().or(z.literal("")),
});

export async function createCaptureAction(formData: FormData): Promise<ActionResult> {
  const parsed = captureSchema.safeParse({
    content: String(formData.get("content") ?? ""),
    type: String(formData.get("type") ?? "idea"),
    url: String(formData.get("url") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const id = uid(); const now = new Date().toISOString();
  db.insert(knowledgeCaptures).values({ id, content: parsed.data.content, type: parsed.data.type, url: parsed.data.url || null, status: "inbox", createdAt: now, updatedAt: now }).run();
  rev(); return { ok: true, id };
}

export async function archiveCaptureAction(id: string): Promise<ActionResult> {
  db.update(knowledgeCaptures).set({ status: "archived", updatedAt: new Date().toISOString() }).where(eq(knowledgeCaptures.id, id)).run();
  rev(); return { ok: true };
}

export async function deleteCaptureAction(id: string): Promise<ActionResult> {
  db.delete(knowledgeCaptures).where(eq(knowledgeCaptures.id, id)).run();
  rev(); return { ok: true };
}

export async function organizeCaptureAsNoteAction(id: string): Promise<ActionResult> {
  const c = db.select().from(knowledgeCaptures).where(eq(knowledgeCaptures.id, id)).get();
  if (!c) return { ok: false, error: "Item não encontrado." };
  const now = new Date().toISOString();
  const noteId = uid();
  db.insert(notes).values({ id: noteId, title: c.content.slice(0, 80), content: c.content, createdAt: now, updatedAt: now }).run();
  db.update(knowledgeCaptures).set({ status: "organized", updatedAt: now }).where(eq(knowledgeCaptures.id, id)).run();
  rev(); return { ok: true, id: noteId };
}

export async function organizeCaptureAsKnowledgeAction(id: string): Promise<ActionResult> {
  const c = db.select().from(knowledgeCaptures).where(eq(knowledgeCaptures.id, id)).get();
  if (!c) return { ok: false, error: "Item não encontrado." };
  const now = new Date().toISOString();
  const pageId = uid();
  db.insert(knowledgePages).values({ id: pageId, title: c.content.slice(0, 80), content: c.content, description: null, category: null, createdAt: now, updatedAt: now }).run();
  db.update(knowledgeCaptures).set({ status: "organized", updatedAt: now }).where(eq(knowledgeCaptures.id, id)).run();
  rev(); return { ok: true, id: pageId };
}

export async function organizeCaptureAsDocumentAction(id: string): Promise<ActionResult> {
  const c = db.select().from(knowledgeCaptures).where(eq(knowledgeCaptures.id, id)).get();
  if (!c) return { ok: false, error: "Item não encontrado." };
  const now = new Date().toISOString();
  const docId = uid();
  db.insert(documents).values({ id: docId, title: c.content.slice(0, 80), description: c.content, category: null, createdAt: now, updatedAt: now }).run();
  db.update(knowledgeCaptures).set({ status: "organized", updatedAt: now }).where(eq(knowledgeCaptures.id, id)).run();
  rev(); return { ok: true, id: docId };
}

export async function organizeCaptureAsTaskAction(id: string): Promise<ActionResult> {
  const c = db.select().from(knowledgeCaptures).where(eq(knowledgeCaptures.id, id)).get();
  if (!c) return { ok: false, error: "Item não encontrado." };
  const now = new Date().toISOString();
  db.insert(tasks).values({ id: uid(), title: c.content.slice(0, 200), status: "todo", priority: "medium", recurrence: "none", createdAt: now, updatedAt: now }).run();
  db.update(knowledgeCaptures).set({ status: "organized", updatedAt: now }).where(eq(knowledgeCaptures.id, id)).run();
  rev(); return { ok: true };
}

/* ---------- Knowledge pages (Base de Conhecimento) ---------- */

const pageSchema = z.object({
  title: z.string().trim().min(1, "Título é obrigatório.").max(200),
  description: z.string().max(1000).optional().or(z.literal("")),
  content: z.string().max(500_000).optional(),
  category: z.string().trim().max(120).optional().or(z.literal("")),
});

export async function createKnowledgePageAction(input: { title: string; category?: string | null }): Promise<ActionResult> {
  const parsed = pageSchema.safeParse({ title: input.title, category: input.category ?? "" });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const id = uid(); const now = new Date().toISOString();
  db.insert(knowledgePages).values({ id, title: parsed.data.title, description: null, content: "", category: parsed.data.category || null, createdAt: now, updatedAt: now }).run();
  rev(); return { ok: true, id };
}

export async function updateKnowledgePageAction(id: string, data: { title?: string; description?: string | null; content?: string; category?: string | null; isFavorite?: boolean }): Promise<ActionResult> {
  const page = db.select().from(knowledgePages).where(eq(knowledgePages.id, id)).get();
  if (!page) return { ok: false, error: "Página não encontrada." };
  db.update(knowledgePages).set({
    ...(data.title !== undefined ? { title: data.title.trim() || page.title } : {}),
    ...(data.description !== undefined ? { description: data.description || null } : {}),
    ...(data.content !== undefined ? { content: data.content } : {}),
    ...(data.category !== undefined ? { category: data.category || null } : {}),
    ...(data.isFavorite !== undefined ? { isFavorite: data.isFavorite } : {}),
    updatedAt: new Date().toISOString(),
  }).where(eq(knowledgePages.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleKnowledgeFavoriteAction(id: string): Promise<ActionResult> {
  const p = db.select().from(knowledgePages).where(eq(knowledgePages.id, id)).get(); if (!p) return { ok: false, error: "Página não encontrada." };
  db.update(knowledgePages).set({ isFavorite: !p.isFavorite, updatedAt: new Date().toISOString() }).where(eq(knowledgePages.id, id)).run();
  rev(); return { ok: true };
}

export async function deleteKnowledgePageAction(id: string): Promise<ActionResult> {
  db.delete(knowledgePages).where(eq(knowledgePages.id, id)).run();
  rev(); return { ok: true };
}

