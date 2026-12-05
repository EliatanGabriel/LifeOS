"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { uid } from "@/lib/utils";
import { createTaskSchema } from "./schemas";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function createTaskAction(formData: FormData): Promise<ActionResult> {
  const raw = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    priority: String(formData.get("priority") ?? "medium"),
    dueDate: String(formData.get("dueDate") ?? ""),
    areaId: String(formData.get("areaId") ?? ""),
  };

  const parsed = createTaskSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const now = new Date().toISOString();
  db.insert(tasks)
    .values({
      id: uid(),
      title: parsed.data.title,
      description: parsed.data.description || null,
      priority: parsed.data.priority,
      dueDate: parsed.data.dueDate || null,
      areaId: parsed.data.areaId || null,
      status: "todo",
      createdAt: now,
      updatedAt: now,
    })
    .run();

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function toggleTaskStatusAction(taskId: string): Promise<ActionResult> {
  const existing = db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt)))
    .get();

  if (!existing) return { ok: false, error: "Tarefa não encontrada." };

  const nextStatus = existing.status === "done" ? "todo" : "done";
  const now = new Date().toISOString();
  db.update(tasks)
    .set({
      status: nextStatus,
      completedAt: nextStatus === "done" ? now : null,
      updatedAt: now,
    })
    .where(eq(tasks.id, taskId))
    .run();

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const now = new Date().toISOString();
  db.update(tasks)
    .set({ deletedAt: now, updatedAt: now })
    .where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt)))
    .run();

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { ok: true };
}
