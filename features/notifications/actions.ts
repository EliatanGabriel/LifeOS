"use server";

import { revalidatePath } from "next/cache";
import { eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { PREF_KEYS, setPreference, getPreferences } from "@/features/settings/prefs";
import type { NotificationPrefs } from "@/features/settings/prefs";
import { isValidId } from "@/lib/security";

export type ActionResult = { ok: true } | { ok: false; error: string };

function rev() {
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
}

export async function markNotificationReadAction(id: string): Promise<ActionResult> {
  if (!isValidId(id)) return { ok: false, error: "Notificação inválida." };
  db.update(notifications).set({ readAt: new Date().toISOString() }).where(eq(notifications.id, id)).run();
  rev();
  return { ok: true };
}

export async function markNotificationUnreadAction(id: string): Promise<ActionResult> {
  if (!isValidId(id)) return { ok: false, error: "Notificação inválida." };
  db.update(notifications).set({ readAt: null }).where(eq(notifications.id, id)).run();
  rev();
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  db.update(notifications).set({ readAt: new Date().toISOString() }).where(isNull(notifications.readAt)).run();
  rev();
  return { ok: true };
}

export async function deleteNotificationAction(id: string): Promise<ActionResult> {
  if (!isValidId(id)) return { ok: false, error: "Notificação inválida." };
  db.delete(notifications).where(eq(notifications.id, id)).run();
  rev();
  return { ok: true };
}

export async function deleteAllNotificationsAction(): Promise<ActionResult> {
  db.delete(notifications).run();
  rev();
  return { ok: true };
}

export async function deleteReadNotificationsAction(): Promise<ActionResult> {
  db.delete(notifications).where(isNotNull(notifications.readAt)).run();
  rev();
  return { ok: true };
}

export async function updateNotificationPrefsAction(prefs: Partial<NotificationPrefs>): Promise<ActionResult> {
  try {
    const current = getPreferences().notifications;
    const merged = { ...current, ...prefs };
    setPreference(PREF_KEYS.notifications, JSON.stringify(merged));
    revalidatePath("/settings");
    revalidatePath("/notifications");
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível salvar preferências." };
  }
}
