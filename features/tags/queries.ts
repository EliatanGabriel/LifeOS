import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { tags, taggings } from "@/db/schema";

export type TagView = { taggingId: string; tagId: string; name: string; color: string };

export async function getAllTags() {
  return db.select().from(tags).orderBy(tags.name).all();
}

export async function getTagsForEntity(entityType: string, entityId: string): Promise<TagView[]> {
  return db
    .select({
      taggingId: taggings.id,
      tagId: tags.id,
      name: tags.name,
      color: tags.color,
    })
    .from(taggings)
    .innerJoin(tags, eq(taggings.tagId, tags.id))
    .where(and(eq(taggings.entityType, entityType), eq(taggings.entityId, entityId)))
    .orderBy(tags.name)
    .all();
}

export async function getEntityIdsByTag(entityType: string, tagName: string): Promise<string[]> {
  const norm = tagName.trim().toLowerCase();
  const rows = db
    .select({ entityId: taggings.entityId })
    .from(taggings)
    .innerJoin(tags, eq(taggings.tagId, tags.id))
    .where(and(eq(taggings.entityType, entityType), sql`lower(${tags.name}) = ${norm}`))
    .all();
  return rows.map((r) => r.entityId);
}
