import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { savedLinks } from "@/db/schema";
import { getTagsForEntity, type TagView } from "@/features/tags/queries";

export type LinkView = typeof savedLinks.$inferSelect & { tags: TagView[] };

export async function getLinks(opts: { query?: string; category?: string; tag?: string; favorite?: boolean; archived?: boolean } = {}): Promise<LinkView[]> {
  let rows = db.select().from(savedLinks).orderBy(desc(savedLinks.createdAt)).all();
  rows = rows.filter((l) => (opts.archived ? l.isArchived : !l.isArchived));
  if (opts.favorite) rows = rows.filter((l) => l.isFavorite);
  if (opts.query) { const q = opts.query.toLowerCase(); rows = rows.filter((l) => `${l.title ?? ""} ${l.url} ${l.description ?? ""} ${l.notes ?? ""}`.toLowerCase().includes(q)); }
  if (opts.category) rows = rows.filter((l) => (l.category ?? "").toLowerCase() === opts.category!.toLowerCase());
  const out: LinkView[] = [];
  for (const l of rows) {
    const tags = await getTagsForEntity("link", l.id);
    if (opts.tag && !tags.some((t) => t.name.toLowerCase() === opts.tag!.toLowerCase())) continue;
    out.push({ ...l, tags });
  }
  out.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
  return out;
}

export async function getLink(id: string): Promise<LinkView | null> {
  const l = db.select().from(savedLinks).where(eq(savedLinks.id, id)).get();
  if (!l) return null;
  return { ...l, tags: await getTagsForEntity("link", id) };
}

export async function getLinkCategories(): Promise<string[]> {
  const rows = db.select({ category: savedLinks.category }).from(savedLinks).all();
  return [...new Set(rows.map((r) => r.category).filter((c): c is string => !!c))].sort();
}
