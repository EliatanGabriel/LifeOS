"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { schema } from "@/db";
import { uid } from "@/lib/utils";
import { getWheelSmartView } from "./queries";
import { clamp100, type WheelMode, type WheelWeights } from "./scoring";

const { wheelAreaSettings, wheelScoreHistory } = schema;
export type ActionResult = { ok: true } | { ok: false; error: string };

function rev() { revalidatePath("/wheel"); revalidatePath("/dashboard"); revalidatePath("/areas"); }

async function upsertSetting(areaId: string, patch: Partial<{ mode: WheelMode; dimension: string | null; manualScore100: number | null; weights: string | null }>) {
  const existing = db.select().from(wheelAreaSettings).where(eq(wheelAreaSettings.areaId, areaId)).get();
  const now = new Date().toISOString();
  if (existing) db.update(wheelAreaSettings).set({ ...patch, updatedAt: now }).where(eq(wheelAreaSettings.areaId, areaId)).run();
  else db.insert(wheelAreaSettings).values({ areaId, mode: "manual", dimension: null, manualScore100: null, weights: null, updatedAt: now, ...patch }).run();
}

export async function setWheelAreaModeAction(areaId: string, mode: WheelMode): Promise<ActionResult> {
  if (!areaId) return { ok: false, error: "Área inválida." };
  await upsertSetting(areaId, { mode }); rev(); return { ok: true };
}

export async function setWheelAreaDimensionAction(areaId: string, dimension: string | null): Promise<ActionResult> {
  if (!areaId) return { ok: false, error: "Área inválida." };
  await upsertSetting(areaId, { dimension: dimension || null }); rev(); return { ok: true };
}

export async function setWheelAreaWeightsAction(areaId: string, weights: WheelWeights): Promise<ActionResult> {
  if (!areaId) return { ok: false, error: "Área inválida." };
  await upsertSetting(areaId, { weights: JSON.stringify(weights) }); rev(); return { ok: true };
}

export async function setWheelAreaManualScoreAction(areaId: string, score100: number | null): Promise<ActionResult> {
  if (!areaId) return { ok: false, error: "Área inválida." };
  await upsertSetting(areaId, { manualScore100: score100 === null ? null : clamp100(score100) }); rev(); return { ok: true };
}

/** snapshot explícito do histórico (não chamado ao render; evita duplicidade de eventos). Não altera wheel_scores. */
export async function recordWheelScoreSnapshotAction(areaId: string, kind: "auto" | "manual" | "snapshot" = "snapshot"): Promise<ActionResult> {
  const view = await getWheelSmartView(); const v = view.find((x) => x.areaId === areaId);
  if (!v) return { ok: false, error: "Área não encontrada." };
  const now = new Date().toISOString();
  db.insert(wheelScoreHistory).values({
    id: uid(), areaId: v.areaId, areaName: v.areaName, score: v.score100, previousScore: v.previousScore,
    delta: v.previousScore !== null ? v.score100 - v.previousScore : null, kind, mode: v.mode, reason: v.reason, source: v.source, createdAt: now,
  }).run();
  rev(); return { ok: true };
}

/** histórico AUTOMÁTICO seguro: recalcula; grava só se mudou; não chamado no render; sem duplicar; só modo automático. */
export async function recordWheelScoreChanges(areaId?: string): Promise<ActionResult> {
  try {
    const view = await getWheelSmartView(); const list = areaId ? view.filter((x) => x.areaId === areaId) : view;
    const now = new Date().toISOString();
    for (const v of list) {
      if (v.mode !== "auto") continue; // manual não é tocado
      if (v.previousScore !== null && v.score100 === v.previousScore) continue; // sem mudança -> não duplica
      db.insert(wheelScoreHistory).values({
        id: uid(), areaId: v.areaId, areaName: v.areaName, score: v.score100, previousScore: v.previousScore,
        delta: v.previousScore !== null ? v.score100 - v.previousScore : null, kind: "auto", mode: v.mode, reason: v.reason, source: v.source, createdAt: now,
      }).run();
    }
    rev(); return { ok: true };
  } catch { return { ok: false, error: "Falha ao registrar histórico." }; }
}
