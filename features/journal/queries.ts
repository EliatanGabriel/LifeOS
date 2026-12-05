import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalEntries } from "@/db/schema";
import { getTagsForEntity, type TagView } from "@/features/tags/queries";

export type JournalView = typeof journalEntries.$inferSelect & { tags: TagView[] };

export async function getJournalEntries(opts: { query?: string; tag?: string; month?: string; favorite?: boolean } = {}): Promise<JournalView[]> {
  let rows = db.select().from(journalEntries).orderBy(desc(journalEntries.date), desc(journalEntries.createdAt)).all();
  if (opts.month) rows = rows.filter((j) => j.date.startsWith(opts.month!));
  if (opts.favorite) rows = rows.filter((j) => j.isFavorite);
  if (opts.query) { const q = opts.query.toLowerCase(); rows = rows.filter((j) => `${j.title ?? ""} ${j.content ?? ""}`.toLowerCase().includes(q)); }
  const out: JournalView[] = [];
  for (const j of rows) {
    const tags = await getTagsForEntity("journal", j.id);
    if (opts.tag && !tags.some((t) => t.name.toLowerCase() === opts.tag!.toLowerCase())) continue;
    out.push({ ...j, tags });
  }
  return out;
}

export async function getJournalEntry(id: string): Promise<JournalView | null> {
  const j = db.select().from(journalEntries).where(eq(journalEntries.id, id)).get();
  if (!j) return null;
  return { ...j, tags: await getTagsForEntity("journal", id) };
}

// map date -> entries for calendar view
export async function getJournalCalendar(month: string): Promise<Record<string, JournalView[]>> {
  const entries = await getJournalEntries({ month });
  const map: Record<string, JournalView[]> = {};
  for (const e of entries) (map[e.date] ??= []).push(e);
  return map;
}

export async function getRecentJournal(limit = 5) {
  return db.select().from(journalEntries).orderBy(desc(journalEntries.date)).limit(limit).all();
}
