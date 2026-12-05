"use server";

import { revalidatePath } from "next/cache";
import { createBackup, restoreBackup, validateBackup, getBackupDir, type BackupValidation } from "./service";
import { PREF_KEYS, setPreference, getBackupLocation } from "@/features/settings/prefs";

export type ActionResult = { ok: true; message?: string; path?: string } | { ok: false; error: string };

function rev() { revalidatePath("/settings/backup"); revalidatePath("/settings"); }

export async function createBackupAction(location?: string, includeFiles?: boolean): Promise<ActionResult> {
  const res = await createBackup({ kind: "manual", location: location || getBackupLocation() || undefined, includeFiles });
  if (!res.ok) return { ok: false, error: res.error };
  rev();
  return { ok: true, message: "Backup criado.", path: res.path };
}

export async function validateBackupAction(path: string): Promise<{ ok: boolean; validation: BackupValidation }> {
  if (!path) return { ok: false, validation: { ok: false, errors: ["Caminho inválido."], warnings: [] } };
  return { ok: true, validation: validateBackup(path) };
}

export async function restoreBackupAction(path: string, confirmed: boolean): Promise<ActionResult> {
  if (!path) return { ok: false, error: "Selecione um backup." };
  const res = await restoreBackup(path, { confirmed });
  if (!res.ok) return { ok: false, error: res.error };
  rev();
  return { ok: true, message: `Backup restaurado. Backup de segurança salvo em ${res.safetyBackup}.`, path: res.safetyBackup };
}

export async function setBackupLocationAction(location: string): Promise<ActionResult> {
  try {
    const dir = getBackupDir(location);
    setPreference(PREF_KEYS.backupLocation, dir);
    rev();
    return { ok: true, message: dir };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Erro." }; }
}
