"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { tasks, taskSubitems } from "@/db/schema";
import { nextRecurrenceDate, uid } from "@/lib/utils";
import { subitemSchema, taskSchema } from "./schemas";
import { emitEvent } from "@/features/automations/engine";
import { recordActivity } from "@/lib/activity";
import { recordWheelScoreChanges } from "@/features/wheel/actions";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidate() {
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/projects");
  revalidatePath("/inbox");
  revalidatePath("/wheel");
  void recordWheelScoreChanges();
}

function parseTask(formData: FormData) {
  return taskSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    status: String(formData.get("status") ?? "todo"),
    priority: String(formData.get("priority") ?? "medium"),
    dueDate: String(formData.get("dueDate") ?? ""),
    dueTime: String(formData.get("dueTime") ?? ""),
    categoryId: String(formData.get("categoryId") ?? ""),
    projectId: String(formData.get("projectId") ?? ""),
    goalId: String(formData.get("goalId") ?? ""),
    areaId: String(formData.get("areaId") ?? ""),
    recurrence: String(formData.get("recurrence") ?? "none"),
    reminderAt: String(formData.get("reminderAt") ?? ""),
  });
}

function values(data: ReturnType<typeof taskSchema.parse>, now: string) {
  return {
    title: data.title,
    description: data.description || null,
    status: data.status,
    priority: data.priority,
    dueDate: data.dueDate || null,
    dueTime: data.dueTime || null,
    categoryId: data.categoryId || null,
    projectId: data.projectId || null,
    goalId: data.goalId || null,
    areaId: data.areaId || null,
    recurrence: data.recurrence,
    reminderAt: data.reminderAt || null,
    updatedAt: now,
  };
}

export async function createTaskAction(formData: FormData): Promise<ActionResult> {
  const parsed = parseTask(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const now = new Date().toISOString();
  const newId = uid();
  db.insert(tasks).values({
    id: newId,
    ...values(parsed.data, now),
    completedAt: parsed.data.status === "done" ? now : null,
    createdAt: now,
  }).run();
  recordActivity({ type: "task.created", title: `Tarefa criada: ${parsed.data.title}`, entityType: "task", entityId: newId, href: `/tasks/${newId}` });
  revalidate();
  return { ok: true };
}

export async function updateTaskAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, error: "Tarefa inválida." };
  const parsed = parseTask(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const existing = db.select().from(tasks).where(and(eq(tasks.id, id), isNull(tasks.deletedAt))).get();
  if (!existing) return { ok: false, error: "Tarefa não encontrada." };
  const now = new Date().toISOString();
  db.update(tasks).set({
    ...values(parsed.data, now),
    completedAt: parsed.data.status === "done" ? (existing.completedAt ?? now) : null,
  }).where(eq(tasks.id, id)).run();
  if (parsed.data.status === "done" && existing.status !== "done") {
    emitEvent("task.completed", { sourceType: "task", sourceId: id, title: parsed.data.title, href: `/tasks/${id}`, date: now.slice(0, 10), status: "done" });
  } else {
    recordActivity({ type: "task.updated", title: `Tarefa atualizada: ${parsed.data.title}`, entityType: "task", entityId: id, href: `/tasks/${id}` });
  }
  revalidate();
  return { ok: true };
}

export async function toggleTaskStatusAction(taskId: string): Promise<ActionResult> {
  const existing = db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).get();
  if (!existing) return { ok: false, error: "Tarefa não encontrada." };
  const nextStatus = existing.status === "done" ? "todo" : "done";
  const now = new Date().toISOString();
  db.update(tasks).set({
    status: nextStatus,
    completedAt: nextStatus === "done" ? now : null,
    updatedAt: now,
  }).where(eq(tasks.id, taskId)).run();

  // For recurring tasks, when marking done create the next occurrence.
  if (nextStatus === "done" && existing.recurrence !== "none" && existing.dueDate) {
    const nextDue = nextRecurrenceDate(existing.dueDate, existing.recurrence);
    db.insert(tasks).values({
      id: uid(),
      title: existing.title,
      description: existing.description,
      status: "todo",
      priority: existing.priority,
      dueDate: nextDue,
      dueTime: existing.dueTime,
      categoryId: existing.categoryId,
      projectId: existing.projectId,
      goalId: existing.goalId,
      recurrence: existing.recurrence,
      reminderAt: existing.reminderAt,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }).run();
  }

  if (nextStatus === "done") {
    emitEvent("task.completed", { sourceType: "task", sourceId: taskId, title: existing.title, href: `/tasks/${taskId}`, date: now.slice(0, 10), status: "done", priority: existing.priority, categoryId: existing.categoryId });
  } else {
    recordActivity({ type: "task.updated", title: `Tarefa reaberta: ${existing.title}`, entityType: "task", entityId: taskId, href: `/tasks/${taskId}` });
  }
  revalidate();
  return { ok: true };
}

export async function setTaskStatusAction(taskId: string, status: "todo" | "doing" | "done"): Promise<ActionResult> {
  const existing = db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).get();
  if (!existing) return { ok: false, error: "Tarefa não encontrada." };
  const now = new Date().toISOString();
  db.update(tasks).set({
    status,
    completedAt: status === "done" ? (existing.completedAt ?? now) : null,
    updatedAt: now,
  }).where(eq(tasks.id, taskId)).run();
  if (status === "done" && existing.status !== "done") {
    emitEvent("task.completed", { sourceType: "task", sourceId: taskId, title: existing.title, href: `/tasks/${taskId}`, date: now.slice(0, 10), status: "done", priority: existing.priority, categoryId: existing.categoryId });
  }
  revalidate();
  return { ok: true };
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const now = new Date().toISOString();
  db.update(tasks).set({ deletedAt: now, updatedAt: now }).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).run();
  revalidate();
  return { ok: true };
}

export async function addSubitemAction(formData: FormData): Promise<ActionResult> {
  const parsed = subitemSchema.safeParse({
    taskId: String(formData.get("taskId") ?? ""),
    title: String(formData.get("title") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const count = db.select().from(taskSubitems).where(eq(taskSubitems.taskId, parsed.data.taskId)).all().length;
  db.insert(taskSubitems).values({
    id: uid(),
    taskId: parsed.data.taskId,
    title: parsed.data.title,
    done: false,
    order: count,
    createdAt: new Date().toISOString(),
  }).run();
  revalidate();
  return { ok: true };
}

export async function toggleSubitemAction(id: string): Promise<ActionResult> {
  const item = db.select().from(taskSubitems).where(eq(taskSubitems.id, id)).get();
  if (!item) return { ok: false, error: "Item não encontrado." };
  db.update(taskSubitems).set({ done: !item.done }).where(eq(taskSubitems.id, id)).run();
  revalidate();
  return { ok: true };
}

export async function deleteSubitemAction(id: string): Promise<ActionResult> {
  db.delete(taskSubitems).where(eq(taskSubitems.id, id)).run();
  revalidate();
  return { ok: true };
}
