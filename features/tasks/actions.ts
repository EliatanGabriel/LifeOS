"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { tasks, taskSubitems } from "@/db/schema";
import { nextRecurrenceDate, uid } from "@/lib/utils";
import { subitemSchema, subitemUpdateSchema, taskSchema } from "./schemas";
import { emitEvent } from "@/features/automations/engine";
import { recordActivity } from "@/lib/activity";
import { recordWheelScoreChanges } from "@/features/wheel/actions";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidate() {
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/projects");
  revalidatePath("/goals"); // progresso de metas depende de tarefas concluídas
  revalidatePath("/planning"); // integração com Planejamento
  revalidatePath("/inbox");
  revalidatePath("/wheel");
  void recordWheelScoreChanges(); // pontuação automática da Roda da Vida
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
    recurrenceIntervalDays: formData.get("recurrenceIntervalDays") === null ? "" : String(formData.get("recurrenceIntervalDays") ?? ""),
    estimateMinutes: formData.get("estimateMinutes") === null ? "" : String(formData.get("estimateMinutes") ?? ""),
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
    recurrenceIntervalDays: data.recurrence === "custom" ? Math.max(1, data.recurrenceIntervalDays ?? 1) : null,
    estimateMinutes: data.estimateMinutes ?? null,
    reminderAt: data.reminderAt || null,
    updatedAt: now,
  };
}

type TaskRow = typeof tasks.$inferSelect;

/** Recorrência: ao concluir tarefa recorrente, cria próxima ocorrência (não duplica; preserva vínculos). */
function spawnNextOccurrence(existing: TaskRow, now: string) {
  if (existing.recurrence === "none" || !existing.dueDate) return;
  const nextDue = nextRecurrenceDate(existing.dueDate, existing.recurrence, existing.recurrenceIntervalDays ?? 1);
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
    areaId: existing.areaId,
    recurrence: existing.recurrence,
    recurrenceIntervalDays: existing.recurrenceIntervalDays,
    estimateMinutes: existing.estimateMinutes,
    reminderAt: existing.reminderAt,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }).run();
}

function emitTaskCompleted(task: TaskRow, now: string) {
  emitEvent("task.completed", { sourceType: "task", sourceId: task.id, title: task.title, href: `/tasks/${task.id}`, date: now.slice(0, 10), status: "done", priority: task.priority, categoryId: task.categoryId });
}

// ---------- criação / edição ----------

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
    const updated = db.select().from(tasks).where(eq(tasks.id, id)).get();
    if (updated) { emitTaskCompleted(updated, now); spawnNextOccurrence(updated, now); }
    recordActivity({ type: "task.completed", title: `Tarefa concluída: ${parsed.data.title}`, entityType: "task", entityId: id, href: `/tasks/${id}` });
  } else if (parsed.data.status !== "done" && existing.status === "done") {
    recordActivity({ type: "task.reopened", title: `Tarefa reaberta: ${parsed.data.title}`, entityType: "task", entityId: id, href: `/tasks/${id}` });
  } else {
    recordActivity({ type: "task.updated", title: `Tarefa atualizada: ${parsed.data.title}`, entityType: "task", entityId: id, href: `/tasks/${id}` });
  }
  revalidate();
  return { ok: true };
}

// ---------- status (checkbox / kanban / concluir / reabrir) ----------

export async function toggleTaskStatusAction(taskId: string): Promise<ActionResult> {
  const existing = db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).get();
  if (!existing) return { ok: false, error: "Tarefa não encontrada." };
  const nextStatus = existing.status === "done" ? "todo" : "done";
  return applyStatus(existing, nextStatus);
}

export async function setTaskStatusAction(taskId: string, status: "todo" | "doing" | "done"): Promise<ActionResult> {
  const existing = db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).get();
  if (!existing) return { ok: false, error: "Tarefa não encontrada." };
  return applyStatus(existing, status);
}

function applyStatus(existing: TaskRow, status: "todo" | "doing" | "done"): ActionResult {
  const now = new Date().toISOString();
  const wasDone = existing.status === "done";
  db.update(tasks).set({
    status,
    completedAt: status === "done" ? (existing.completedAt ?? now) : null,
    updatedAt: now,
  }).where(eq(tasks.id, existing.id)).run();

  if (status === "done" && !wasDone) {
    const updated = db.select().from(tasks).where(eq(tasks.id, existing.id)).get() ?? existing;
    emitTaskCompleted(updated, now);
    recordActivity({ type: "task.completed", title: `Tarefa concluída: ${existing.title}`, entityType: "task", entityId: existing.id, href: `/tasks/${existing.id}` });
    spawnNextOccurrence(existing, now); // recorrente: cria próxima ocorrência
  } else if (status !== "done" && wasDone) {
    recordActivity({ type: "task.reopened", title: `Tarefa reaberta: ${existing.title}`, entityType: "task", entityId: existing.id, href: `/tasks/${existing.id}` });
  }
  revalidate();
  return { ok: true };
}

// ---------- exclusão (com confirmação no cliente) ----------

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const now = new Date().toISOString();
  const existing = db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).get();
  db.update(tasks).set({ deletedAt: now, updatedAt: now }).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).run();
  recordActivity({ type: "task.deleted", title: `Tarefa excluída: ${existing?.title ?? taskId}`, entityType: "task", entityId: taskId, href: `/tasks/${taskId}` });
  revalidate();
  return { ok: true };
}

// ---------- subtarefas / checklist ----------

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

export async function updateSubitemAction(formData: FormData): Promise<ActionResult> {
  const parsed = subitemUpdateSchema.safeParse({ id: String(formData.get("id") ?? ""), title: String(formData.get("title") ?? "") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const item = db.select().from(taskSubitems).where(eq(taskSubitems.id, parsed.data.id)).get();
  if (!item) return { ok: false, error: "Item não encontrado." };
  db.update(taskSubitems).set({ title: parsed.data.title }).where(eq(taskSubitems.id, parsed.data.id)).run();
  revalidate();
  return { ok: true };
}

export async function deleteSubitemAction(id: string): Promise<ActionResult> {
  db.delete(taskSubitems).where(eq(taskSubitems.id, id)).run();
  revalidate();
  return { ok: true };
}

// ---------- detalhes (carregamento sob demanda para o painel) ----------

export type TaskExtras = {
  history: { id: string; type: string; title: string; createdAt: string }[];
  timeEntries: { id: string; title: string; durationSec: number; date: string; kind: string }[];
  timeSpentSec: number;
};

export async function getTaskExtrasAction(taskId: string): Promise<TaskExtras> {
  const { getTaskHistory, getTaskTimeEntries, getTaskTimeSpentSec } = await import("./queries");
  const [history, timeEntries, timeSpentSec] = await Promise.all([
    getTaskHistory(taskId),
    getTaskTimeEntries(taskId),
    getTaskTimeSpentSec(taskId),
  ]);
  return {
    history: history.map((h) => ({ id: h.id, type: h.type, title: h.title, createdAt: h.createdAt })),
    timeEntries: timeEntries.map((t) => ({ id: t.id, title: t.title, durationSec: t.durationSec, date: t.date, kind: t.kind })),
    timeSpentSec,
  };
}
