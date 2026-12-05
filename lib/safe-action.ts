import { safeErrorMessage } from "@/lib/security";

export type SafeResult<T = unknown> = { ok: true; data?: T } | { ok: false; error: string };

/**
 * Envolve uma server action: captura erros e devolve mensagem segura
 * (sem expor SQL, paths, segredos ou stack). Nunca vaza internals.
 */
export async function safeAction<T>(fn: () => Promise<T>, fallback = "Ocorreu um erro. Tente novamente."): Promise<T | { ok: false; error: string }> {
  try { return await fn(); }
  catch (err) { return { ok: false, error: safeErrorMessage(err, fallback) }; }
}
