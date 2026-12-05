import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { knowledgePages, knowledgeCaptures, notes, documents, savedLinks, journalEntries } from "@/db/schema";
import { getTagsForEntity, type TagView } from "@/features/tags/queries";

export type KnowledgePage = typeof knowledgePages.$inferSelect & { tags: TagView[] };

export async function getKnowledgePages(opts: { query?: string; category?: string; tag?: string } = {}): Promise<KnowledgePage[]> {
  let rows = db.select().from(knowledgePages).orderBy(desc(knowledgePages.updatedAt)).all();
  if (opts.query) {
    const q = opts.query.toLowerCase();
    rows = rows.filter((p) => `${p.title} ${p.description ?? ""} ${p.category ?? ""}`.toLowerCase().includes(q));
  }
  if (opts.category) rows = rows.filter((p) => (p.category ?? "").toLowerCase() === opts.category!.toLowerCase());
  const out: KnowledgePage[] = [];
  for (const p of rows) {
    const tags = await getTagsForEntity("knowledge", p.id);
    if (opts.tag && !tags.some((t) => t.name.toLowerCase() === opts.tag!.toLowerCase())) continue;
    out.push({ ...p, tags });
  }
  // favorites first
  out.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
  return out;
}

export async function getKnowledgePage(id: string): Promise<KnowledgePage | null> {
  const p = db.select().from(knowledgePages).where(eq(knowledgePages.id, id)).get();
  if (!p) return null;
  return { ...p, tags: await getTagsForEntity("knowledge", id) };
}

export async function getKnowledgeCategories(): Promise<string[]> {
  const rows = db.select({ category: knowledgePages.category }).from(knowledgePages).all();
  return [...new Set(rows.map((r) => r.category).filter((c): c is string => !!c))].sort();
}

/* ---------- Captures (Inbox de conhecimento) ---------- */

export async function getCaptures(status: "inbox" | "organized" | "archived" | "all" = "inbox") {
  const rows = db.select().from(knowledgeCaptures).orderBy(desc(knowledgeCaptures.createdAt)).all();
  return status === "all" ? rows : rows.filter((c) => c.status === status);
}

export async function getCaptureCounts() {
  const rows = db.select().from(knowledgeCaptures).all();
  return {
    inbox: rows.filter((c) => c.status === "inbox").length,
    organized: rows.filter((c) => c.status === "organized").length,
    archived: rows.filter((c) => c.status === "archived").length,
  };
}

/* ---------- Review / organization ---------- */

export async function getKnowledgeReview() {
  const now = Date.now();
  const STALE_MS = 30 * 24 * 60 * 60 * 1000;

  const notesRows = db.select().from(notes).where(eq(notes.isArchived, false)).all().filter((n) => !n.deletedAt);
  const docsRows = db.select().from(documents).orderBy(desc(documents.updatedAt)).all();
  const linksRows = db.select().from(savedLinks).where(eq(savedLinks.isArchived, false)).orderBy(desc(savedLinks.createdAt)).all();
  const journalRows = db.select().from(journalEntries).orderBy(desc(journalEntries.date)).all();
  const captures = db.select().from(knowledgeCaptures).where(eq(knowledgeCaptures.status, "inbox")).orderBy(desc(knowledgeCaptures.createdAt)).all();

  // notes without tags (uncategorized)
  const notesUncategorized: typeof notesRows = [];
  for (const n of notesRows) {
    const tags = await getTagsForEntity("note", n.id);
    if (!n.folderId && tags.length === 0) notesUncategorized.push(n);
  }

  return {
    recentNotes: [...notesRows].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6),
    uncategorizedNotes: notesUncategorized.slice(0, 10),
    pendingCaptures: captures.slice(0, 10),
    recentDocuments: docsRows.slice(0, 6),
    recentLinks: linksRows.slice(0, 6),
    favorites: {
      notes: notesRows.filter((n) => n.isFavorite).slice(0, 6),
      documents: docsRows.filter((d) => d.isFavorite).slice(0, 6),
      knowledge: db.select().from(knowledgePages).where(eq(knowledgePages.isFavorite, true)).all().slice(0, 6),
      links: linksRows.filter((l) => l.isFavorite).slice(0, 6),
      journal: journalRows.filter((j) => j.isFavorite).slice(0, 6),
    },
    staleNotes: notesRows.filter((n) => now - new Date(n.updatedAt).getTime() > STALE_MS).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)).slice(0, 10),
  };
}

/* ---------- Dashboard widgets ---------- */

export async function getKnowledgeDashboard() {
  const recentNotes = db.select().from(notes).where(eq(notes.isArchived, false)).orderBy(desc(notes.updatedAt)).limit(5).all().filter((n) => !n.deletedAt);
  const recentCaptures = db.select().from(knowledgeCaptures).where(eq(knowledgeCaptures.status, "inbox")).orderBy(desc(knowledgeCaptures.createdAt)).limit(5).all();
  const favoriteDocuments = db.select().from(documents).where(eq(documents.isFavorite, true)).orderBy(desc(documents.updatedAt)).limit(5).all();
  const savedLinksRecent = db.select().from(savedLinks).where(eq(savedLinks.isArchived, false)).orderBy(desc(savedLinks.createdAt)).limit(5).all();
  const recentJournal = db.select().from(journalEntries).orderBy(desc(journalEntries.date)).limit(5).all();
  const pendingCaptures = db.select().from(knowledgeCaptures).where(eq(knowledgeCaptures.status, "inbox")).all().length;

  return { recentNotes, recentCaptures, favoriteDocuments, savedLinksRecent, recentJournal, pendingCaptures };
}
