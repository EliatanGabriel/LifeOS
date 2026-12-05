"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { taskCategories } from "@/db/schema";
import { uid } from "@/lib/utils";
import { categorySchema } from "./schemas";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidate() {
  revalidatePath("/tasks");
  revalidatePath("/projects");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath("/inbox");
}

export async function createCategoryAction(formData: FormData): Promise<ActionResult> {
  const parsed = categorySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    color: String(formData.get("color") ?? "#64748b"),
    icon: String(formData.get("icon") ?? "Tag"),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const now = new Date().toISOString();
  db.insert(taskCategories).values({
    id: uid(),
    name: parsed.data.name,
    color: parsed.data.color,
    icon: parsed.data.icon,
    description: parsed.data.description || null,
    createdAt: now,
    updatedAt: now,
  }).run();
  revalidate();
  return { ok: true };
}

export async function updateCategoryAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, error: "Categoria inválida." };
  const parsed = categorySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    color: String(formData.get("color") ?? "#64748b"),
    icon: String(formData.get("icon") ?? "Tag"),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  db.update(taskCategories).set({
    name: parsed.data.name,
    color: parsed.data.color,
    icon: parsed.data.icon,
    description: parsed.data.description || null,
    updatedAt: new Date().toISOString(),
  }).where(eq(taskCategories.id, id)).run();
  revalidate();
  return { ok: true };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  if (!id) return { ok: false, error: "Categoria inválida." };
  db.delete(taskCategories).where(eq(taskCategories.id, id)).run();
  revalidate();
  return { ok: true };
}
