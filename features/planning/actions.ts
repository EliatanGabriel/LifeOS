"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { weeklyPlans, monthlyPlans, yearlyPlans, wheelAssessments, wheelScores } from "@/db/schema";
import { uid } from "@/lib/utils";
import { safeAction } from "@/lib/safe-action";
import { monthlyPlanSchema, weeklyPlanSchema, wheelSchema, yearlyPlanSchema } from "./schemas";
import {
  parseMilestoneList, parseObjectiveList, parsePriorityList, parseStringArray,
  serializeMilestoneList, serializeObjectiveList, serializePriorityList,
} from "./lists";

export type ActionResult = { ok: true } | { ok: false; error: string };

function rev() {
  revalidatePath("/planning");
  revalidatePath("/wheel");
  revalidatePath("/dashboard");
  revalidatePath("/areas");
}

// ---------- helpers ----------

function cleanText(v: string | undefined): string | null {
  if (v === undefined) return null;
  const t = v.trim();
  return t.length ? t : null;
}

/** Aplica apenas campos presentes no FormData (não apaga campos não enviados). */
type Payload = Record<string, string | number | null>;

function putText(fd: FormData, payload: Payload, name: string, column: string) {
  if (!fd.has(name)) return;
  payload[column] = cleanText(fd.get(name)?.toString() ?? "");
}

// ---------- semanal ----------

export async function saveWeeklyPlanAction(formData: FormData): Promise<ActionResult> {
  const parsed = weeklyPlanSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;
  const fd = formData;

  const payload: Payload = {};
  if (d.weekStart) payload.weekStart = d.weekStart;
  putText(fd, payload, "goalsText", "goalsText");
  putText(fd, payload, "wins", "wins");
  putText(fd, payload, "pending", "pending");
  putText(fd, payload, "lessons", "lessons");
  putText(fd, payload, "mainObjective", "mainObjective");
  putText(fd, payload, "desiredResult", "desiredResult");
  putText(fd, payload, "reviewReflection", "reviewReflection");
  putText(fd, payload, "nextWeekContinue", "nextWeekContinue");
  putText(fd, payload, "nextWeekReorganize", "nextWeekReorganize");
  putText(fd, payload, "nextWeekPriorities", "nextWeekPriorities");

  if (fd.has("priorities")) {
    payload.priorities = serializePriorityList(parsePriorityList(d.priorities ?? ""));
  }
  if (fd.has("goalIds")) payload.goalIds = JSON.stringify(parseStringArray(d.goalIds ?? ""));
  if (fd.has("projectIds")) payload.projectIds = JSON.stringify(parseStringArray(d.projectIds ?? ""));

  const now = new Date().toISOString();
  payload.updatedAt = now;

  return safeAction(async () => {
    const existing = db.select().from(weeklyPlans).where(eq(weeklyPlans.weekStart, d.weekStart)).get();
    if (existing) {
      db.update(weeklyPlans).set(payload).where(eq(weeklyPlans.id, existing.id)).run();
    } else {
      db.insert(weeklyPlans).values({ id: uid(), weekStart: d.weekStart, createdAt: now, ...payload }).run();
    }
    rev();
    return { ok: true as const };
  }, "Não foi possível salvar o planejamento semanal.");
}

// ---------- mensal ----------

export async function saveMonthlyPlanAction(formData: FormData): Promise<ActionResult> {
  const parsed = monthlyPlanSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;
  const fd = formData;

  const payload: Payload = {};
  if (d.month) payload.month = d.month;
  putText(fd, payload, "objectives", "objectives");
  putText(fd, payload, "wins", "wins");
  putText(fd, payload, "review", "review");
  putText(fd, payload, "whatWorked", "whatWorked");
  putText(fd, payload, "whatToImprove", "whatToImprove");

  if (fd.has("priorities")) payload.priorities = serializePriorityList(parsePriorityList(d.priorities ?? ""));
  if (fd.has("goalIds")) payload.goalIds = JSON.stringify(parseStringArray(d.goalIds ?? ""));

  const now = new Date().toISOString();
  payload.updatedAt = now;

  return safeAction(async () => {
    const existing = db.select().from(monthlyPlans).where(eq(monthlyPlans.month, d.month)).get();
    if (existing) {
      db.update(monthlyPlans).set(payload).where(eq(monthlyPlans.id, existing.id)).run();
    } else {
      db.insert(monthlyPlans).values({ id: uid(), month: d.month, createdAt: now, ...payload }).run();
    }
    rev();
    return { ok: true as const };
  }, "Não foi possível salvar o planejamento mensal.");
}

// ---------- anual ----------

export async function saveYearlyPlanAction(formData: FormData): Promise<ActionResult> {
  const parsed = yearlyPlanSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;
  const fd = formData;

  const payload: Payload = {};
  putText(fd, payload, "vision", "vision");
  putText(fd, payload, "whatToBuild", "whatToBuild");
  putText(fd, payload, "keyResult", "keyResult");
  putText(fd, payload, "wins", "wins");
  putText(fd, payload, "review", "review");
  putText(fd, payload, "difficulties", "difficulties");
  putText(fd, payload, "lessons", "lessons");
  // legado `priorities` continua gravável por chamadores antigos; não é apagado pela UI nova
  putText(fd, payload, "priorities", "priorities");

  if (fd.has("objectives")) payload.objectives = serializeObjectiveList(parseObjectiveList(d.objectives ?? ""));
  if (fd.has("milestones")) payload.milestones = serializeMilestoneList(parseMilestoneList(d.milestones ?? ""));

  const now = new Date().toISOString();
  payload.updatedAt = now;

  return safeAction(async () => {
    const existing = db.select().from(yearlyPlans).where(eq(yearlyPlans.year, d.year)).get();
    if (existing) {
      db.update(yearlyPlans).set(payload).where(eq(yearlyPlans.id, existing.id)).run();
    } else {
      db.insert(yearlyPlans).values({ id: uid(), year: d.year, createdAt: now, ...payload }).run();
    }
    rev();
    return { ok: true as const };
  }, "Não foi possível salvar o planejamento anual.");
}

// ---------- Roda da Vida (mantido intacto) ----------

export async function saveWheelAssessmentAction(formData: FormData): Promise<ActionResult> {
  const p = wheelSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Dados inválidos." };
  let scores: { areaId: string; areaName: string; score: number }[] = [];
  try { scores = JSON.parse(p.data.scores); } catch { return { ok: false, error: "Avaliação inválida." }; }
  if (!Array.isArray(scores) || scores.length === 0) return { ok: false, error: "Adicione notas para as áreas." };
  const now = new Date().toISOString();
  const id = uid();
  db.insert(wheelAssessments).values({ id, date: p.data.date, notes: p.data.notes || null, createdAt: now }).run();
  for (const s of scores) db.insert(wheelScores).values({ id: uid(), assessmentId: id, areaId: s.areaId, areaName: s.areaName, score: Math.max(1, Math.min(10, Math.round(Number(s.score) || 1))) }).run();
  rev(); return { ok: true };
}

export async function deleteWheelAssessmentAction(id: string): Promise<ActionResult> { db.delete(wheelAssessments).where(eq(wheelAssessments.id, id)).run(); rev(); return { ok: true }; }
