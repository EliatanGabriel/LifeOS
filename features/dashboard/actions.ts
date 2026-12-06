"use server";

import { revalidatePath } from "next/cache";
import { saveDashboardLayout } from "./queries";
import { WIDGET_REGISTRY, type WidgetSize, type WidgetInstance } from "./widgets-registry";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function saveDashboardLayoutAction(layout: WidgetInstance[]): Promise<ActionResult> {
  try {
    const clean = layout
      .filter((w) => WIDGET_REGISTRY[w.id])
      .map((w) => ({ id: w.id, hidden: !!w.hidden, size: (w.size ?? WIDGET_REGISTRY[w.id].defaultSize) as WidgetSize, kpis: w.kpis }));
    await saveDashboardLayout(clean);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch { return { ok: false, error: "Não foi possível salvar o layout." }; }
}

export async function resetDashboardLayoutAction(): Promise<ActionResult> {
  try {
    const { DEFAULT_LAYOUT } = await import("./widgets-registry");
    await saveDashboardLayout(DEFAULT_LAYOUT);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch { return { ok: false, error: "Não foi possível restaurar." }; }
}
