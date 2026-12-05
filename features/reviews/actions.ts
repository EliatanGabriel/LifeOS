"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { weeklyReviews } from "@/db/schema";
import { uid } from "@/lib/utils";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function saveWeeklyReviewAction(input: { weekStart: string; wins?: string; pending?: string; lessons?: string; nextWeek?: string; rating?: number | null }): Promise<ActionResult> {
  if (!input.weekStart) return { ok: false, error: "Semana inválida." };
  const now = new Date().toISOString();
  const values = {
    wins: input.wins?.slice(0, 4000) || null, pending: input.pending?.slice(0, 4000) || null,
    lessons: input.lessons?.slice(0, 4000) || null, nextWeek: input.nextWeek?.slice(0, 4000) || null,
    rating: input.rating ?? null, updatedAt: now,
  };
  const existing = db.select().from(weeklyReviews).where(eq(weeklyReviews.weekStart, input.weekStart)).get();
  if (existing) db.update(weeklyReviews).set(values).where(eq(weeklyReviews.weekStart, input.weekStart)).run();
  else db.insert(weeklyReviews).values({ id: uid(), weekStart: input.weekStart, createdAt: now, ...values }).run();
  revalidatePath("/reviews");
  return { ok: true };
}
