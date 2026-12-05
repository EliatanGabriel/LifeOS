import { db } from "@/db";
import { notifications } from "@/db/schema";
import { uid } from "@/lib/utils";
import { NOTIFICATION_CATEGORY_PREF, getPreferences, type NotificationPrefs } from "@/features/settings/prefs";
import type { NotificationInput } from "./types";

/** verifica se a categoria está habilitada nas preferências */
export function isCategoryEnabled(category: string, prefs?: NotificationPrefs): boolean {
  const p = prefs ?? getPreferences().notifications;
  if (!p.inApp) return false;
  const key = NOTIFICATION_CATEGORY_PREF[category];
  if (key === undefined || key === null) return true;
  return Boolean(p[key]);
}

/**
 * Insere uma notificação interna. Evita duplicação via `dedupKey`
 * (UNIQUE no banco). Nunca lança erro para não quebrar a operação principal.
 * Retorna true se uma nova notificação foi criada.
 */
export function insertNotification(input: NotificationInput): boolean {
  try {
    if (!isCategoryEnabled(input.category)) return false;
    const now = new Date().toISOString();
    const res = db.insert(notifications).values({
      id: uid(),
      category: input.category.slice(0, 60),
      title: input.title.slice(0, 300),
      body: input.body ? input.body.slice(0, 1000) : null,
      href: input.href ?? null,
      sourceType: input.sourceType ?? null,
      sourceId: input.sourceId ?? null,
      dedupKey: input.dedupKey ? input.dedupKey.slice(0, 300) : null,
      readAt: null,
      createdAt: now,
    }).onConflictDoNothing({ target: notifications.dedupKey }).run();
    return res.changes > 0;
  } catch {
    return false;
  }
}
