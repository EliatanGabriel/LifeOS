"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { insightStates } from "@/db/schema";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function setInsightStateAction(id: string, status: "dismissed" | "resolved" | "active"): Promise<ActionResult> {
  if (!id) return { ok: false, error: "Insight inválido." };
  const now = new Date().toISOString();
  if (status === "active") {
    db.delete(insightStates).where(eq(insightStates.id, id)).run();
  } else {
    db.insert(insightStates).values({ id, status, updatedAt: now })
      .onConflictDoUpdate({ target: insightStates.id, set: { status, updatedAt: now } }).run();
  }
  revalidatePath("/insights");
  revalidatePath("/dashboard");
  return { ok: true };
}
