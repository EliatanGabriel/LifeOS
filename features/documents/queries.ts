import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, documentFiles, storedFiles, documentFolders } from "@/db/schema";
import { getTagsForEntity, type TagView } from "@/features/tags/queries";

export type DocumentView = typeof documents.$inferSelect & { tags: TagView[] };

export type AttachedFile = {
  documentFileId: string;
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
};

export async function getDocuments(opts: { query?: string; category?: string; tag?: string; favorite?: boolean; folderId?: string | null } = {}): Promise<DocumentView[]> {
  let rows = db.select().from(documents).orderBy(desc(documents.updatedAt)).all();
  if (opts.folderId === null) rows = rows.filter((d) => !d.folderId);
  else if (opts.folderId !== undefined) rows = rows.filter((d) => d.folderId === opts.folderId);
  if (opts.query) { const q = opts.query.toLowerCase(); rows = rows.filter((d) => `${d.title} ${d.description ?? ""} ${d.category ?? ""}`.toLowerCase().includes(q)); }
  if (opts.category) rows = rows.filter((d) => (d.category ?? "").toLowerCase() === opts.category!.toLowerCase());
  if (opts.favorite) rows = rows.filter((d) => d.isFavorite);
  const out: DocumentView[] = [];
  for (const d of rows) {
    const tags = await getTagsForEntity("document", d.id);
    if (opts.tag && !tags.some((t) => t.name.toLowerCase() === opts.tag!.toLowerCase())) continue;
    out.push({ ...d, tags });
  }
  return out;
}

export async function getDocument(id: string): Promise<DocumentView | null> {
  const d = db.select().from(documents).where(eq(documents.id, id)).get();
  if (!d) return null;
  return { ...d, tags: await getTagsForEntity("document", id) };
}

export async function getDocumentFolders() {
  return db.select().from(documentFolders).orderBy(documentFolders.name).all();
}

export async function getDocumentCategories(): Promise<string[]> {
  const rows = db.select({ category: documents.category }).from(documents).all();
  return [...new Set(rows.map((r) => r.category).filter((c): c is string => !!c))].sort();
}

export async function getDocumentFiles(documentId: string): Promise<AttachedFile[]> {
  const rows = db
    .select({
      documentFileId: documentFiles.id,
      id: storedFiles.id,
      originalName: storedFiles.originalName,
      mimeType: storedFiles.mimeType,
      sizeBytes: storedFiles.sizeBytes,
      fileName: storedFiles.fileName,
      createdAt: documentFiles.createdAt,
    })
    .from(documentFiles)
    .innerJoin(storedFiles, eq(documentFiles.fileId, storedFiles.id))
    .where(eq(documentFiles.documentId, documentId))
    .orderBy(documentFiles.createdAt)
    .all();
  return rows.map((r) => ({ ...r, url: `/api/files/${encodeURIComponent(r.fileName)}` }));
}

export async function getRecentDocuments(limit = 5) {
  return db.select().from(documents).orderBy(desc(documents.updatedAt)).limit(limit).all();
}
