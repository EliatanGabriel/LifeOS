"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { goals, goalMilestones, goalUpdates, tasks, projects } from "@/db/schema";
import { uid } from "@/lib/utils";
import { emitEvent } from "@/features/automations/engine";
import { recordWheelScoreChanges } from "@/features/wheel/actions";
import { goalSchema, milestoneSchema, updateGoalSchema, goalValueUpdateSchema, goalProgressUpdateSchema, goalCompletionSchema } from "./schemas";
import { computeGoalProgress, goalTypeOf, initialProgressValues, clampPercent } from "./progress";
import { safeAction } from "@/lib/safe-action";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidate(id?: string) {
  revalidatePath("/goals");
  revalidatePath("/dashboard");
  revalidatePath("/areas");
  revalidatePath("/projects");
  revalidatePath("/tasks");
  revalidatePath("/wheel");
  revalidatePath("/planning");
  if (id) revalidatePath(`/goals/${id}`);
  void recordWheelScoreChanges(); // recalcula pontuação automática da Roda da Vida (dimensões auto)
}

function emptyToNull(v: string | null | undefined): string | null {
  const t = (v ?? "").trim();
  return t.length ? t : null;
}

function emitCompleted(id: string, title: string, progress: number, previousProgress: number) {
  if (progress >= 100 && previousProgress < 100) {
    emitEvent("goal.completed", { sourceType: "goal", sourceId: id, title, href: `/goals/${id}`, percent: 100, status: "done" });
  }
}

// ---------- criação ----------

export async function createGoalAction(formData: FormData): Promise<ActionResult> {
  const parsed = goalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;
  const now = new Date().toISOString();
  const type = goalTypeOf(d.metricType);

  // Progresso inicial automático por tipo (não solicita "Progresso atual (%)").
  const init = initialProgressValues(type, { startValue: d.startValue, targetValue: d.targetValue, currentValue: d.currentValue });
  const startValue = init.startValue;
  const targetValue = init.targetValue;
  const currentValue = init.currentValue;
  const status = d.status ?? "active";
  const progressPercent = status === "done" ? 100 : init.progressPercent;

  return safeAction(async () => {
    db.insert(goals).values({
      id: uid(),
      title: d.title,
      description: emptyToNull(d.description),
      motivation: emptyToNull(d.motivation),
      // `horizon` NÃO é solicitado; usa padrão do banco. Preserva compatibilidade.
      areaId: emptyToNull(d.areaId),
      priority: d.priority,
      status,
      startDate: emptyToNull(d.startDate),
      targetDate: emptyToNull(d.targetDate),
      metricType: d.metricType,
      unit: type === "numeric" ? emptyToNull(d.unit) : null,
      startValue, targetValue, currentValue,
      progressPercent,
      createdAt: now, updatedAt: now,
    }).run();
    revalidate();
    return { ok: true as const };
  }, "Não foi possível criar a meta.");
}

// ---------- edição (atualização parcial; nada é resetado) ----------

export async function updateGoalAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, error: "Meta inválida." };
  const existing = db.select().from(goals).where(eq(goals.id, id)).get();
  if (!existing) return { ok: false, error: "Meta não encontrada." };

  const parsed = updateGoalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;
  const has = (k: string) => formData.has(k);

  // mescla com o existente (só campos enviados mudam)
  const metricType = d.metricType ?? existing.metricType;
  const status = d.status ?? existing.status;
  const startValue = has("startValue") && d.startValue !== undefined ? d.startValue : existing.startValue;
  const targetValue = has("targetValue") && d.targetValue !== undefined ? d.targetValue : existing.targetValue;
  const currentValue = has("currentValue") && d.currentValue !== undefined ? d.currentValue : existing.currentValue;
  const progressPercent = computeGoalProgress({ metricType, startValue, targetValue, currentValue, status });

  const now = new Date().toISOString();
  const payload: Record<string, string | number | null> = { updatedAt: now, progressPercent };
  if (has("title") && d.title !== undefined) payload.title = d.title;
  if (has("description")) payload.description = emptyToNull(d.description);
  if (has("motivation")) payload.motivation = emptyToNull(d.motivation);
  if (has("areaId")) payload.areaId = emptyToNull(d.areaId);
  if (has("priority") && d.priority) payload.priority = d.priority;
  if (has("status") && d.status) payload.status = d.status;
  if (has("startDate")) payload.startDate = emptyToNull(d.startDate);
  if (has("targetDate")) payload.targetDate = emptyToNull(d.targetDate);
  if (has("metricType") && d.metricType) payload.metricType = d.metricType;
  if (has("unit")) payload.unit = emptyToNull(d.unit);
  if (has("startValue") && d.startValue !== undefined) payload.startValue = startValue;
  if (has("targetValue") && d.targetValue !== undefined) payload.targetValue = targetValue;
  if (has("currentValue") && d.currentValue !== undefined) payload.currentValue = currentValue;
  // `horizon` NÃO é alterado; `progressPercent` recalculado; registro antigo preservado.

  return safeAction(async () => {
    db.update(goals).set(payload).where(eq(goals.id, id)).run();
    emitCompleted(id, (d.title ?? existing.title), progressPercent, existing.progressPercent);
    revalidate(id);
    return { ok: true as const };
  }, "Não foi possível salvar a meta.");
}

// ---------- controles por tipo (mantém lógica após a criação) ----------

/** TIPO Conclusão: marcar concluída ou reabrir. */
export async function setGoalCompletionAction(formData: FormData): Promise<ActionResult> {
  const parsed = goalCompletionSchema.safeParse({
    goalId: String(formData.get("goalId") ?? ""),
    completed: String(formData.get("completed") ?? "") === "true",
  });
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const { goalId, completed } = parsed.data;
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (!g) return { ok: false, error: "Meta não encontrada." };

  const now = new Date().toISOString();
  const status = completed ? "done" : "active";
  // concluir → 100; reabrir → recalcula pelo tipo (não reseta dados; conclusão volta a 0)
  const progressPercent = completed ? 100 : computeGoalProgress({ metricType: g.metricType, startValue: g.startValue, targetValue: g.targetValue, currentValue: g.currentValue, status: "active" });
  return safeAction(async () => {
    db.update(goals).set({ status, progressPercent, updatedAt: now }).where(eq(goals.id, goalId)).run();
    db.insert(goalUpdates).values({ id: uid(), goalId, note: completed ? "Marcada como concluída" : "Reaberta", progressPercent, currentValue: g.currentValue, createdAt: now }).run();
    if (completed) emitCompleted(goalId, g.title, 100, g.progressPercent);
    revalidate(goalId);
    return { ok: true as const };
  }, "Não foi possível atualizar a meta.");
}

/** TIPO Mensurável: atualizar valor atual. Progresso recalculado automaticamente. */
export async function updateGoalValueAction(formData: FormData): Promise<ActionResult> {
  const parsed = goalValueUpdateSchema.safeParse({
    goalId: String(formData.get("goalId") ?? ""),
    currentValue: String(formData.get("currentValue") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const { goalId, currentValue, note } = parsed.data;
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (!g) return { ok: false, error: "Meta não encontrada." };
  if (goalTypeOf(g.metricType) !== "numeric") return { ok: false, error: "Meta não é mensurável." };

  // progresso calculado sobre meta ativa; conclusão automática ao atingir 100% (reabre ao baixar)
  const progressPercent = computeGoalProgress({ metricType: g.metricType, startValue: g.startValue, targetValue: g.targetValue, currentValue, status: "active" });
  const status = progressPercent >= 100 ? "done" : (g.status === "done" ? "active" : g.status);
  const now = new Date().toISOString();
  return safeAction(async () => {
    db.update(goals).set({ currentValue, progressPercent, status, updatedAt: now }).where(eq(goals.id, goalId)).run();
    db.insert(goalUpdates).values({ id: uid(), goalId, note: note || null, progressPercent, currentValue, createdAt: now }).run();
    emitCompleted(goalId, g.title, progressPercent, g.progressPercent);
    revalidate(goalId);
    return { ok: true as const };
  }, "Não foi possível atualizar o valor.");
}

/** TIPO Progresso: atualizar percentual manual (0..100). */
export async function updateGoalProgressAction(formData: FormData): Promise<ActionResult> {
  const parsed = goalProgressUpdateSchema.safeParse({
    goalId: String(formData.get("goalId") ?? ""),
    progressPercent: String(formData.get("progressPercent") ?? formData.get("currentValue") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const { goalId, progressPercent: rawPercent, note } = parsed.data;
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (!g) return { ok: false, error: "Meta não encontrada." };
  if (goalTypeOf(g.metricType) !== "progress") return { ok: false, error: "Meta não é de progresso." };

  const percent = clampPercent(rawPercent);
  // status='done' (concluída) força 100; se ativa, usa percent informado. Não auto-conclui.
  const progressPercent = g.status === "done" ? 100 : percent;
  const now = new Date().toISOString();
  return safeAction(async () => {
    db.update(goals).set({ currentValue: percent, progressPercent, updatedAt: now }).where(eq(goals.id, goalId)).run();
    db.insert(goalUpdates).values({ id: uid(), goalId, note: note || null, progressPercent, currentValue: percent, createdAt: now }).run();
    revalidate(goalId);
    return { ok: true as const };
  }, "Não foi possível atualizar o progresso.");
}

/** TIPO Progresso em 100%: marcar concluída (ou reabrir). */
export async function setGoalProgressCompletionAction(formData: FormData): Promise<ActionResult> {
  const goalId = String(formData.get("goalId") ?? "");
  const completed = String(formData.get("completed") ?? "") === "true";
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (!g) return { ok: false, error: "Meta não encontrada." };
  const now = new Date().toISOString();
  const status = completed ? "done" : "active";
  const progressPercent = completed ? 100 : Math.min(99, clampPercent(g.progressPercent)); // reabrir mantém progresso <100
  return safeAction(async () => {
    db.update(goals).set({ status, progressPercent, updatedAt: now }).where(eq(goals.id, goalId)).run();
    db.insert(goalUpdates).values({ id: uid(), goalId, note: completed ? "Marcada como concluída" : "Reaberta", progressPercent, currentValue: completed ? g.targetValue : g.currentValue, createdAt: now }).run();
    if (completed) emitCompleted(goalId, g.title, 100, g.progressPercent);
    revalidate(goalId);
    return { ok: true as const };
  }, "Não foi possível atualizar a meta.");
}

// ---------- histórico de evolução (mantido; compatível) ----------

export async function addGoalUpdateAction(formData: FormData): Promise<ActionResult> {
  const goalId = String(formData.get("goalId") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const currentValueRaw = String(formData.get("currentValue") ?? "");
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get();
  if (!g) return { ok: false, error: "Meta não encontrada." };

  const type = goalTypeOf(g.metricType);
  const hasValue = currentValueRaw !== "" && !Number.isNaN(Number(currentValueRaw));
  let currentValue = g.currentValue;
  let progress: number;
  let status = g.status;
  let setCurrentValue = false;

  if (type === "numeric") {
    currentValue = hasValue ? Number(currentValueRaw) : g.currentValue;
    progress = computeGoalProgress({ metricType: g.metricType, startValue: g.startValue, targetValue: g.targetValue, currentValue, status: g.status === "done" ? "done" : "active" });
    if (progress >= 100 && g.status === "active") status = "done";
    setCurrentValue = true;
  } else if (type === "progress") {
    const percent = hasValue ? clampPercent(Number(currentValueRaw)) : clampPercent(g.progressPercent);
    currentValue = percent;
    progress = g.status === "done" ? 100 : percent;
    if (progress >= 100 && g.status === "active") status = "done";
    setCurrentValue = true;
  } else {
    // conclusão: registra nota sem mexer em progresso
    progress = g.progressPercent;
  }

  const now = new Date().toISOString();
  const patch: Record<string, string | number> = { progressPercent: progress, updatedAt: now, status };
  if (setCurrentValue) patch.currentValue = currentValue;
  db.insert(goalUpdates).values({ id: uid(), goalId, note: note || null, progressPercent: progress, currentValue, createdAt: now }).run();
  db.update(goals).set(patch).where(eq(goals.id, goalId)).run();
  if (progress >= 100 && g.progressPercent < 100) emitEvent("goal.completed", { sourceType: "goal", sourceId: goalId, title: g.title, href: `/goals/${goalId}`, percent: 100, status: "done" });
  revalidate(goalId); return { ok: true };
}

// ---------- demais ações (preservadas) ----------

export async function deleteGoalAction(id: string): Promise<ActionResult> {
  db.delete(goals).where(eq(goals.id, id)).run();
  db.update(tasks).set({ goalId: null }).where(eq(tasks.goalId, id)).run();
  revalidate(); return { ok: true };
}
export async function addGoalMilestoneAction(formData: FormData): Promise<ActionResult> {
  const parsed = milestoneSchema.safeParse({ goalId: String(formData.get("goalId") ?? ""), title: String(formData.get("title") ?? ""), dueDate: String(formData.get("dueDate") ?? "") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const count = db.select().from(goalMilestones).where(eq(goalMilestones.goalId, parsed.data.goalId)).all().length;
  db.insert(goalMilestones).values({ id: uid(), goalId: parsed.data.goalId, title: parsed.data.title, dueDate: emptyToNull(parsed.data.dueDate), order: count, createdAt: new Date().toISOString() }).run();
  revalidate(parsed.data.goalId); return { ok: true };
}
export async function toggleGoalMilestoneAction(id: string): Promise<ActionResult> {
  const m = db.select().from(goalMilestones).where(eq(goalMilestones.id, id)).get();
  if (!m) return { ok: false, error: "Marco não encontrado." };
  db.update(goalMilestones).set({ doneAt: m.doneAt ? null : new Date().toISOString() }).where(eq(goalMilestones.id, id)).run();
  revalidate(m.goalId); return { ok: true };
}
export async function deleteGoalMilestoneAction(id: string): Promise<ActionResult> {
  const m = db.select().from(goalMilestones).where(eq(goalMilestones.id, id)).get();
  db.delete(goalMilestones).where(eq(goalMilestones.id, id)).run();
  if (m) revalidate(m.goalId); return { ok: true };
}
export async function setTaskGoalAction(taskId: string, goalId: string | null): Promise<ActionResult> {
  if (!taskId) return { ok: false, error: "Tarefa inválida." };
  db.update(tasks).set({ goalId: goalId || null, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId)).run();
  revalidate(); revalidatePath("/my-day"); return { ok: true };
}
export async function setProjectGoalAction(projectId: string, goalId: string | null): Promise<ActionResult> {
  if (!projectId) return { ok: false, error: "Projeto inválido." };
  db.update(projects).set({ goalId: goalId || null, updatedAt: new Date().toISOString() }).where(eq(projects.id, projectId)).run();
  revalidate(); return { ok: true };
}
export async function createTaskFromGoalAction(goalId: string, title: string): Promise<ActionResult> {
  const t = title.trim(); if (!goalId || !t) return { ok: false, error: "Informe um título." };
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get(); if (!g) return { ok: false, error: "Meta não encontrada." };
  const now = new Date().toISOString();
  db.insert(tasks).values({ id: uid(), title: t, status: "todo", priority: g.priority, dueDate: null, goalId, createdAt: now, updatedAt: now }).run();
  revalidate(goalId); revalidatePath("/my-day"); return { ok: true };
}
export async function createProjectFromGoalAction(goalId: string, name: string): Promise<ActionResult> {
  const n = name.trim(); if (!goalId || !n) return { ok: false, error: "Informe um nome." };
  const g = db.select().from(goals).where(eq(goals.id, goalId)).get(); if (!g) return { ok: false, error: "Meta não encontrada." };
  const now = new Date().toISOString();
  db.insert(projects).values({ id: uid(), name: n, status: "active", priority: g.priority, goalId, createdAt: now, updatedAt: now }).run();
  revalidate(goalId); return { ok: true };
}

// reexport para clareza
export { initialProgressValues };
