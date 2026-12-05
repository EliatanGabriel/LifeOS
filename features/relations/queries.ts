import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { relations } from "@/db/schema";
import { resolveEntity } from "@/features/search/queries";
import type { SearchType } from "@/features/search/types";

export type RelatedItem = {
  relationId: string;
  type: string;
  id: string;
  title: string;
  href: string;
  subtitle?: string;
  relationType: string;
  direction: "outgoing" | "incoming";
};

export async function getRelatedItems(entityType: string, entityId: string): Promise<RelatedItem[]> {
  const rows = db
    .select()
    .from(relations)
    .where(
      or(
        and(eq(relations.sourceType, entityType), eq(relations.sourceId, entityId)),
        and(eq(relations.targetType, entityType), eq(relations.targetId, entityId)),
      ),
    )
    .all();

  const items: RelatedItem[] = [];
  for (const r of rows) {
    const outgoing = r.sourceType === entityType && r.sourceId === entityId;
    const otherType = outgoing ? r.targetType : r.sourceType;
    const otherId = outgoing ? r.targetId : r.sourceId;
    const resolved = await resolveEntity(otherType, otherId);
    if (!resolved) continue; // target was deleted
    items.push({
      relationId: r.id,
      type: otherType,
      id: otherId,
      title: resolved.title,
      href: resolved.href,
      subtitle: resolved.subtitle,
      relationType: r.relationType,
      direction: outgoing ? "outgoing" : "incoming",
    });
  }
  return items;
}

export function relationTypeLabel(t: string) { return t === "related" ? "Relacionado" : t; }
export { typeLabel } from "@/features/search/types";
export type { SearchType };
