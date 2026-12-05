"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { automations } from "@/db/schema";
import { uid } from "@/lib/utils";
import { scanScheduledEvents } from "./scheduler";
import { ensureDefaultAutomations } from "./seed";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function rev() {
  revalidatePath("/automations");
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
}

const automationSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório.").max(200),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  enabled: z.boolean().optional(),
  triggerType: z.enum(["event", "schedule"]).default("event"),
  event: z.string().trim().min(1, "Gatilho é obrigatório.").max(100),
  conditions: z.string().max(4000).optional().or(z.literal("")), // JSON
  actionType: z.string().trim().min(1, "Ação é obrigatória.").max(100),
  actionConfig: z.string().max(4000).optional().or(z.literal("")), // JSON
});

function validJsonOrEmpty(s: string | undefined): string | null {
  if (!s || !s.trim()) return null;
  try { JSON.parse(s); return s; } catch { return null; }
}

export async function createAutomationAction(input: z.input<typeof automationSchema>): Promise<ActionResult> {
  const p = automationSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Dados inválidos." };
  const now = new Date().toISOString();
  const id = uid();
  db.insert(automations).values({
    id, name: p.data.name, description: p.data.description || null, enabled: p.data.enabled ?? true,
    triggerType: p.data.triggerType, event: p.data.event,
    conditions: validJsonOrEmpty(p.data.conditions), actionType: p.data.actionType, actionConfig: validJsonOrEmpty(p.data.actionConfig),
    createdAt: now, updatedAt: now,
  }).run();
  rev();
  return { ok: true, id };
}

export async function updateAutomationAction(id: string, input: z.input<typeof automationSchema>): Promise<ActionResult> {
  if (!id) return { ok: false, error: "Automação inválida." };
  const p = automationSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Dados inválidos." };
  const existing = db.select().from(automations).where(eq(automations.id, id)).get();
  if (!existing) return { ok: false, error: "Automação não encontrada." };
  db.update(automations).set({
    name: p.data.name, description: p.data.description || null, enabled: p.data.enabled ?? existing.enabled,
    triggerType: p.data.triggerType, event: p.data.event,
    conditions: validJsonOrEmpty(p.data.conditions), actionType: p.data.actionType, actionConfig: validJsonOrEmpty(p.data.actionConfig),
    updatedAt: new Date().toISOString(),
  }).where(eq(automations.id, id)).run();
  rev();
  return { ok: true, id };
}

export async function toggleAutomationAction(id: string): Promise<ActionResult> {
  const a = db.select().from(automations).where(eq(automations.id, id)).get();
  if (!a) return { ok: false, error: "Automação não encontrada." };
  db.update(automations).set({ enabled: !a.enabled, updatedAt: new Date().toISOString() }).where(eq(automations.id, id)).run();
  rev();
  return { ok: true };
}

export async function deleteAutomationAction(id: string): Promise<ActionResult> {
  db.delete(automations).where(eq(automations.id, id)).run();
  rev();
  return { ok: true };
}

/** roda a verificação de gatilhos temporais sob demanda */
export async function runScheduledChecksAction(): Promise<ActionResult & { events?: number }> {
  ensureDefaultAutomations();
  const { events } = scanScheduledEvents();
  rev();
  return { ok: true, events };
}
