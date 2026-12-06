"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { schema } from "@/db";
import { uid, todayISO } from "@/lib/utils";

const { timeEntries } = schema;
export type ActionResult = { ok: true } | { ok: false; error: string };

export async function addTimeEntryAction(input: {
  taskId?: string | null; projectId?: string | null; categoryId?: string | null;
  title: string; notes?: string | null; durationSec: number;
  startedAt?: string | null; endedAt?: string | null; date?: string; kind?: "focus" | "manual";
}): Promise<ActionResult> {
  const title = (input.title ?? "").trim();
  if (!title) return { ok: false, error: "Informe um título." };
  const durationSec = Math.max(0, Math.round(input.durationSec || 0));
  const date = input.date ?? (input.endedAt?.slice(0, 10) || todayISO());
  const now = new Date().toISOString();
  db.insert(timeEntries).values({
    id: uid(), taskId: input.taskId || null, projectId: input.projectId || null, categoryId: input.categoryId || null,
    title: title.slice(0, 200), notes: input.notes?.slice(0, 2000) || null, durationSec,
    startedAt: input.startedAt ?? null, endedAt: input.endedAt ?? null, date, kind: input.kind ?? "focus", createdAt: now,
  }).run();
  revalidate();
  return { ok: true };
}

export async function deleteTimeEntryAction(id: string): Promise<ActionResult> {
  db.delete(timeEntries).where(eq(timeEntries.id, id)).run();
  revalidate(); return { ok: true };
}

function revalidate() {
  revalidatePath("/focus"); revalidatePath("/reports"); revalidatePath("/growth"); revalidatePath("/timeline"); revalidatePath("/dashboard");
}
