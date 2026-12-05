import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { notes, noteFolders } from "@/db/schema";
import { getTagsForEntity, type TagView } from "@/features/tags/queries";

export type NoteWithTags = typeof notes.$inferSelect & { tags: TagView[] };

export type NoteFilters = {
  query?: string;
  folderId?: string | null; // null = no folder; undefined = all
  tag?: string;
  favorite?: boolean;
  pinned?: boolean;
  archived?: boolean;
};

export async function getNote(id: string): Promise<NoteWithTags | null> {
  const n = db.select().from(notes).where(and(eq(notes.id, id), isNull(notes.deletedAt))).get();
  if (!n) return null;
  return { ...n, tags: await getTagsForEntity("note", id) };
}

export async function getNotes(filters: NoteFilters = {}): Promise<NoteWithTags[]> {
  let rows = db.select().from(notes).where(isNull(notes.deletedAt)).all();

  rows = rows.filter((n) => (filters.archived ? n.isArchived : !n.isArchived));
  if (filters.favorite) rows = rows.filter((n) => n.isFavorite);
  if (filters.pinned) rows = rows.filter((n) => n.isPinned);
  if (filters.folderId === null) rows = rows.filter((n) => !n.folderId);
  else if (filters.folderId !== undefined) rows = rows.filter((n) => n.folderId === filters.folderId);

  if (filters.query) {
    const q = filters.query.trim().toLowerCase();
    rows = rows.filter((n) => `${n.title} ${stripHtml(n.content)}`.toLowerCase().includes(q));
  }

  // pinned first, then by updatedAt desc
  rows.sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.localeCompare(a.updatedAt));

  const withTags: NoteWithTags[] = [];
  for (const n of rows) {
    const tags = await getTagsForEntity("note", n.id);
    if (filters.tag) {
      const has = tags.some((t) => t.name.toLowerCase() === filters.tag!.toLowerCase());
      if (!has) continue;
    }
    withTags.push({ ...n, tags });
  }
  return withTags;
}

export async function getRecentNotes(limit = 5): Promise<NoteWithTags[]> {
  const rows = db.select().from(notes).where(and(isNull(notes.deletedAt), eq(notes.isArchived, false))).orderBy(desc(notes.updatedAt)).limit(limit).all();
  const out: NoteWithTags[] = [];
  for (const n of rows) out.push({ ...n, tags: await getTagsForEntity("note", n.id) });
  return out;
}

export async function getFolders() {
  return db.select().from(noteFolders).orderBy(noteFolders.order, noteFolders.name).all();
}

export function stripHtml(s: string | null | undefined): string {
  if (!s) return "";
  return s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}
