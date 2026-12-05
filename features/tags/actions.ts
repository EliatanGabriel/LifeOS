"use server";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { tags, taggings } from "@/db/schema";
import { uid } from "@/lib/utils";

export type ActionResult = { ok: true } | { ok: false; error: string };

function rev() {
  revalidatePath("/notes");
  revalidatePath("/knowledge");
  revalidatePath("/documents");
  revalidatePath("/links");
  revalidatePath("/journal");
  revalidatePath("/search");
}

function normalize(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function getOrCreateTag(name: string): string | null {
  const norm = normalize(name);
  if (!norm) return null;
  const existing = db.select().from(tags).where(sql`lower(${tags.name}) = ${norm}`).get();
  if (existing) return existing.id;
  const id = uid();
  db.insert(tags).values({ id, name: norm, color: "#64748b", createdAt: new Date().toISOString() }).run();
  return id;
}

export async function addTagAction(entityType: string, entityId: string, name: string): Promise<ActionResult> {
  if (!entityType || !entityId) return { ok: false, error: "Entidade inválida." };
  const tagId = getOrCreateTag(name);
  if (!tagId) return { ok: false, error: "Tag vazia." };
  // avoid duplicates
  const dup = db.select().from(taggings).where(and(eq(taggings.tagId, tagId), eq(taggings.entityType, entityType), eq(taggings.entityId, entityId))).get();
  if (!dup) db.insert(taggings).values({ id: uid(), tagId, entityType, entityId, createdAt: new Date().toISOString() }).run();
  rev();
  return { ok: true };
}

export async function removeTaggingAction(taggingId: string): Promise<ActionResult> {
  db.delete(taggings).where(eq(taggings.id, taggingId)).run();
  rev();
  return { ok: true };
}

export async function setEntityTagsAction(entityType: string, entityId: string, names: string[]): Promise<ActionResult> {
  if (!entityType || !entityId) return { ok: false, error: "Entidade inválida." };
  // clear existing
  db.delete(taggings).where(and(eq(taggings.entityType, entityType), eq(taggings.entityId, entityId))).run();
  const seen = new Set<string>();
  for (const raw of names) {
    const norm = normalize(raw);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    const tagId = getOrCreateTag(norm);
    if (tagId) db.insert(taggings).values({ id: uid(), tagId, entityType, entityId, createdAt: new Date().toISOString() }).run();
  }
  rev();
  return { ok: true };
}
