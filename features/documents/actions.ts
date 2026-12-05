"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, documentFiles, storedFiles, documentFolders } from "@/db/schema";
import { uid } from "@/lib/utils";
import { z } from "zod";
import fs from "node:fs";
import path from "node:path";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function rev() {
  revalidatePath("/documents");
  revalidatePath("/knowledge");
  revalidatePath("/dashboard");
  revalidatePath("/search");
}

const docSchema = z.object({
  title: z.string().trim().min(1, "Título é obrigatório.").max(200),
  description: z.string().max(2000).optional().or(z.literal("")),
  category: z.string().trim().max(120).optional().or(z.literal("")),
});

export async function createDocumentAction(formData: FormData): Promise<ActionResult> {
  const parsed = docSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    category: String(formData.get("category") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const id = uid(); const now = new Date().toISOString();
  db.insert(documents).values({ id, title: parsed.data.title, description: parsed.data.description || null, category: parsed.data.category || null, createdAt: now, updatedAt: now }).run();
  rev(); return { ok: true, id };
}

export async function updateDocumentAction(id: string, data: { title?: string; description?: string | null; category?: string | null; folderId?: string | null; isFavorite?: boolean }): Promise<ActionResult> {
  const d = db.select().from(documents).where(eq(documents.id, id)).get(); if (!d) return { ok: false, error: "Documento não encontrado." };
  db.update(documents).set({
    ...(data.title !== undefined ? { title: data.title.trim() || d.title } : {}),
    ...(data.description !== undefined ? { description: data.description || null } : {}),
    ...(data.category !== undefined ? { category: data.category || null } : {}),
    ...((data as { folderId?: string | null }).folderId !== undefined ? { folderId: (data as { folderId?: string | null }).folderId ?? null } : {}),
    ...(data.isFavorite !== undefined ? { isFavorite: data.isFavorite } : {}),
    updatedAt: new Date().toISOString(),
  }).where(eq(documents.id, id)).run();
  rev(); return { ok: true };
}

/* ---------- Document folders ---------- */
export async function createDocumentFolderAction(name: string): Promise<ActionResult> {
  if (!name.trim()) return { ok: false, error: "Nome é obrigatório." };
  const id = uid(); const now = new Date().toISOString();
  db.insert(documentFolders).values({ id, name: name.trim().slice(0, 120), createdAt: now, updatedAt: now }).run();
  rev(); return { ok: true, id };
}
export async function renameDocumentFolderAction(id: string, name: string): Promise<ActionResult> {
  if (!name.trim()) return { ok: false, error: "Nome inválido." };
  db.update(documentFolders).set({ name: name.trim().slice(0, 120), updatedAt: new Date().toISOString() }).where(eq(documentFolders.id, id)).run();
  rev(); return { ok: true };
}
export async function deleteDocumentFolderAction(id: string): Promise<ActionResult> {
  db.update(documents).set({ folderId: null }).where(eq(documents.folderId, id)).run();
  db.delete(documentFolders).where(eq(documentFolders.id, id)).run();
  rev(); return { ok: true };
}
export async function moveDocumentAction(id: string, folderId: string | null): Promise<ActionResult> {
  db.update(documents).set({ folderId, updatedAt: new Date().toISOString() }).where(eq(documents.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleDocumentFavoriteAction(id: string): Promise<ActionResult> {
  const d = db.select().from(documents).where(eq(documents.id, id)).get(); if (!d) return { ok: false, error: "Documento não encontrado." };
  db.update(documents).set({ isFavorite: !d.isFavorite, updatedAt: new Date().toISOString() }).where(eq(documents.id, id)).run();
  rev(); return { ok: true };
}

export async function deleteDocumentAction(id: string): Promise<ActionResult> {
  // remove stored files on disk
  const files = db.select().from(storedFiles).innerJoin(documentFiles, eq(documentFiles.fileId, storedFiles.id)).where(eq(documentFiles.documentId, id)).all();
  for (const row of files) {
    try { fs.unlinkSync(row.stored_files.storagePath); } catch { /* ignore */ }
    db.delete(storedFiles).where(eq(storedFiles.id, row.stored_files.id)).run();
  }
  db.delete(documents).where(eq(documents.id, id)).run();
  rev(); return { ok: true };
}

export async function attachFileToDocumentAction(documentId: string, fileId: string): Promise<ActionResult> {
  const d = db.select().from(documents).where(eq(documents.id, documentId)).get(); if (!d) return { ok: false, error: "Documento não encontrado." };
  db.insert(documentFiles).values({ id: uid(), documentId, fileId, createdAt: new Date().toISOString() }).run();
  rev(); return { ok: true };
}

export async function removeDocumentFileAction(documentFileId: string): Promise<ActionResult> {
  const link = db.select().from(documentFiles).where(eq(documentFiles.id, documentFileId)).get(); if (!link) return { ok: true };
  db.delete(documentFiles).where(eq(documentFiles.id, documentFileId)).run();
  // delete underlying stored file if no longer referenced
  const stillUsed = db.select().from(documentFiles).where(eq(documentFiles.fileId, link.fileId)).all().length;
  if (!stillUsed) {
    const f = db.select().from(storedFiles).where(eq(storedFiles.id, link.fileId)).get();
    if (f) { try { fs.unlinkSync(f.storagePath); } catch { /* ignore */ } db.delete(storedFiles).where(eq(storedFiles.id, f.id)).run(); }
  }
  rev(); return { ok: true };
}

// re-export uploads dir helper for the route handler
export async function getUploadsDir(): Promise<string> {
  const dir = path.join(process.cwd(), "data", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
