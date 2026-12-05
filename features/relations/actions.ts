"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { relations } from "@/db/schema";
import { uid } from "@/lib/utils";

export type ActionResult = { ok: true } | { ok: false; error: string };

function rev() {
  revalidatePath("/notes");
  revalidatePath("/knowledge");
  revalidatePath("/documents");
  revalidatePath("/links");
  revalidatePath("/journal");
  revalidatePath("/tasks");
  revalidatePath("/projects");
  revalidatePath("/goals");
  revalidatePath("/areas");
  revalidatePath("/finance");
  revalidatePath("/dashboard");
}

export async function addRelationAction(
  sourceType: string,
  sourceId: string,
  targetType: string,
  targetId: string,
  relationType = "related",
): Promise<ActionResult> {
  if (!sourceType || !sourceId || !targetType || !targetId) return { ok: false, error: "Dados inválidos." };
  if (sourceType === targetType && sourceId === targetId) return { ok: false, error: "Não é possível relacionar um item a si mesmo." };
  const dup = db
    .select()
    .from(relations)
    .where(and(eq(relations.sourceType, sourceType), eq(relations.sourceId, sourceId), eq(relations.targetType, targetType), eq(relations.targetId, targetId)))
    .get();
  if (dup) return { ok: true };
  db.insert(relations).values({ id: uid(), sourceType, sourceId, targetType, targetId, relationType, createdAt: new Date().toISOString() }).run();
  rev();
  return { ok: true };
}

export async function removeRelationAction(id: string): Promise<ActionResult> {
  db.delete(relations).where(eq(relations.id, id)).run();
  rev();
  return { ok: true };
}
