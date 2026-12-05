"use server";

import { revalidatePath } from "next/cache";
import { PREF_KEYS, setPreference, type AppPreferences } from "./prefs";

export type ActionResult = { ok: true } | { ok: false; error: string };

function rev() { revalidatePath("/", "layout"); }

export async function updateProfileAction(data: { displayName: string }): Promise<ActionResult> {
  setPreference(PREF_KEYS.displayName, data.displayName.trim().slice(0, 100) || "Você");
  rev();
  return { ok: true };
}

export async function updateAppearanceAction(data: Partial<AppPreferences["appearance"]> & { theme?: AppPreferences["appearance"]["theme"] }): Promise<ActionResult> {
  try {
    if (data.theme) setPreference(PREF_KEYS.theme, data.theme);
    if (data.accentColor) setPreference(PREF_KEYS.accentColor, data.accentColor.slice(0, 30));
    if (data.sidebarCollapsed !== undefined) setPreference(PREF_KEYS.sidebarCollapsed, String(data.sidebarCollapsed));
    if (data.compactMode !== undefined) setPreference(PREF_KEYS.compactMode, String(data.compactMode));
    rev();
    return { ok: true };
  } catch { return { ok: false, error: "Não foi possível salvar." }; }
}

export async function updateGeneralPrefsAction(data: {
  locale?: string; currency?: string; timezone?: string; dateFormat?: string; timeFormat?: string; firstDayOfWeek?: number;
}): Promise<ActionResult> {
  try {
    if (data.locale) setPreference(PREF_KEYS.locale, data.locale.slice(0, 20));
    if (data.currency) setPreference(PREF_KEYS.currency, data.currency.slice(0, 10).toUpperCase());
    if (data.timezone) setPreference(PREF_KEYS.timezone, data.timezone.slice(0, 60));
    if (data.dateFormat) setPreference(PREF_KEYS.dateFormat, data.dateFormat.slice(0, 20));
    if (data.timeFormat) setPreference(PREF_KEYS.timeFormat, data.timeFormat);
    if (data.firstDayOfWeek !== undefined) setPreference(PREF_KEYS.firstDayOfWeek, String(data.firstDayOfWeek));
    rev();
    return { ok: true };
  } catch { return { ok: false, error: "Não foi possível salvar." }; }
}

export async function updateNotificationPrefsAction(prefs: Partial<AppPreferences["notifications"]>): Promise<ActionResult> {
  const { getPreferences } = await import("./prefs");
  const merged = { ...getPreferences().notifications, ...prefs };
  setPreference(PREF_KEYS.notifications, JSON.stringify(merged));
  rev();
  return { ok: true };
}

export async function updateProductivityPrefsAction(prefs: Partial<AppPreferences["productivity"]>): Promise<ActionResult> {
  const { getPreferences } = await import("./prefs");
  const merged = { ...getPreferences().productivity, ...prefs };
  setPreference(PREF_KEYS.productivity, JSON.stringify(merged));
  rev();
  return { ok: true };
}
