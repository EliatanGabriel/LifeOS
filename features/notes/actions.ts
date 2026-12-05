"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notes, noteFolders } from "@/db/schema";
import { uid, todayISO } from "@/lib/utils";
import { folderSchema, noteSchema } from "./schemas";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function rev() {
  revalidatePath("/notes");
  revalidatePath("/knowledge");
  revalidatePath("/dashboard");
  revalidatePath("/search");
  revalidatePath("/inbox");
}

/* ---------- Notes ---------- */

export async function createNoteAction(input?: { title?: string; folderId?: string | null }): Promise<ActionResult> {
  const id = uid();
  const now = new Date().toISOString();
  db.insert(notes).values({
    id,
    title: input?.title?.trim() || "Nova nota",
    content: "",
    folderId: input?.folderId ?? null,
    createdAt: now,
    updatedAt: now,
  }).run();
  rev();
  return { ok: true, id };
}

export async function updateNoteAction(id: string, data: { title?: string; content?: string; folderId?: string | null; color?: string | null }): Promise<ActionResult> {
  const note = db.select().from(notes).where(eq(notes.id, id)).get();
  if (!note) return { ok: false, error: "Nota não encontrada." };
  const parsed = noteSchema.partial().safeParse(data);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  db.update(notes).set({
    ...(parsed.data.title !== undefined ? { title: parsed.data.title.trim() || "Nota sem título" } : {}),
    ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
    ...(parsed.data.folderId !== undefined ? { folderId: parsed.data.folderId ?? null } : {}),
    ...(parsed.data.color !== undefined ? { color: parsed.data.color ?? null } : {}),
    updatedAt: new Date().toISOString(),
  }).where(eq(notes.id, id)).run();
  rev();
  return { ok: true };
}

// autosave entry point
export async function autosaveNoteAction(id: string, title: string, content: string): Promise<ActionResult> {
  return updateNoteAction(id, { title, content });
}

export async function toggleNoteFavoriteAction(id: string): Promise<ActionResult> {
  const n = db.select().from(notes).where(eq(notes.id, id)).get(); if (!n) return { ok: false, error: "Nota não encontrada." };
  db.update(notes).set({ isFavorite: !n.isFavorite, updatedAt: new Date().toISOString() }).where(eq(notes.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleNotePinnedAction(id: string): Promise<ActionResult> {
  const n = db.select().from(notes).where(eq(notes.id, id)).get(); if (!n) return { ok: false, error: "Nota não encontrada." };
  db.update(notes).set({ isPinned: !n.isPinned, updatedAt: new Date().toISOString() }).where(eq(notes.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleNoteArchivedAction(id: string): Promise<ActionResult> {
  const n = db.select().from(notes).where(eq(notes.id, id)).get(); if (!n) return { ok: false, error: "Nota não encontrada." };
  db.update(notes).set({ isArchived: !n.isArchived, updatedAt: new Date().toISOString() }).where(eq(notes.id, id)).run();
  rev(); return { ok: true };
}

export async function setNoteColorAction(id: string, color: string | null): Promise<ActionResult> {
  db.update(notes).set({ color, updatedAt: new Date().toISOString() }).where(eq(notes.id, id)).run();
  rev(); return { ok: true };
}

export async function moveNoteAction(id: string, folderId: string | null): Promise<ActionResult> {
  db.update(notes).set({ folderId, updatedAt: new Date().toISOString() }).where(eq(notes.id, id)).run();
  rev(); return { ok: true };
}

export async function duplicateNoteAction(id: string): Promise<ActionResult> {
  const n = db.select().from(notes).where(eq(notes.id, id)).get(); if (!n) return { ok: false, error: "Nota não encontrada." };
  const newId = uid(); const now = new Date().toISOString();
  db.insert(notes).values({
    id: newId,
    title: `${n.title || "Nota sem título"} (cópia)`,
    content: n.content,
    folderId: n.folderId,
    color: n.color,
    isFavorite: false,
    isPinned: false,
    isArchived: n.isArchived,
    createdAt: now,
    updatedAt: now,
  }).run();
  rev(); return { ok: true, id: newId };
}

export async function deleteNoteAction(id: string): Promise<ActionResult> {
  db.update(notes).set({ deletedAt: new Date().toISOString() }).where(eq(notes.id, id)).run();
  rev(); return { ok: true };
}

/* ---------- Folders ---------- */

export async function createFolderAction(name: string, parentId?: string | null): Promise<ActionResult> {
  const parsed = folderSchema.safeParse({ name, parentId });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const id = uid(); const now = new Date().toISOString();
  const count = db.select().from(noteFolders).all().length;
  db.insert(noteFolders).values({ id, name: parsed.data.name, parentId: parsed.data.parentId ?? null, order: count, createdAt: now, updatedAt: now }).run();
  rev(); return { ok: true, id };
}

export async function renameFolderAction(id: string, name: string): Promise<ActionResult> {
  const parsed = folderSchema.partial().safeParse({ name });
  if (!parsed.success || !parsed.data.name) return { ok: false, error: "Nome inválido." };
  db.update(noteFolders).set({ name: parsed.data.name, updatedAt: new Date().toISOString() }).where(eq(noteFolders.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleFolderFavoriteAction(id: string): Promise<ActionResult> {
  const f = db.select().from(noteFolders).where(eq(noteFolders.id, id)).get(); if (!f) return { ok: false, error: "Pasta não encontrada." };
  db.update(noteFolders).set({ isFavorite: !f.isFavorite, updatedAt: new Date().toISOString() }).where(eq(noteFolders.id, id)).run();
  rev(); return { ok: true };
}

export async function deleteFolderAction(id: string): Promise<ActionResult> {
  const folder = db.select().from(noteFolders).where(eq(noteFolders.id, id)).get(); if (!folder) return { ok: false, error: "Pasta não encontrada." };
  // move notes to no folder
  db.update(notes).set({ folderId: null }).where(eq(notes.folderId, id)).run();
  // move subfolders up to parent
  db.update(noteFolders).set({ parentId: folder.parentId }).where(eq(noteFolders.parentId, id)).run();
  db.delete(noteFolders).where(eq(noteFolders.id, id)).run();
  rev(); return { ok: true };
}

export async function moveFolderAction(id: string, parentId: string | null): Promise<ActionResult> {
  if (id === parentId) return { ok: false, error: "Pasta inválida." };
  db.update(noteFolders).set({ parentId, updatedAt: new Date().toISOString() }).where(eq(noteFolders.id, id)).run();
  rev(); return { ok: true };
}

