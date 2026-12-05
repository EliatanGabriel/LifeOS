/* ------------------------------------------------------------------ *
 * Segurança e privacidade
 * - validação de entradas (zod nos schemas de cada feature)
 * - proteção contra operações inválidas
 * - tratamento seguro de erros (sem vazar internals ao usuário/logs)
 * - controle de acesso a arquivos (path traversal)
 * - sanitização de conteúdo
 * ------------------------------------------------------------------ */

import path from "node:path";

/** Mensagem segura para o usuário; nunca expõe stack/SQL/segredos. */
export function safeErrorMessage(err: unknown, fallback = "Ocorreu um erro. Tente novamente."): string {
  if (err instanceof Error) {
    const msg = err.message ?? "";
    // não vaza detalhes internos (SQL, paths, segredos)
    if (/SQLITE|SQL|no such table|database|password|token|secret|key/i.test(msg)) return fallback;
    return msg.length > 200 ? fallback : msg;
  }
  return fallback;
}

/** Remove tags HTML perigosas; React já escapa, isto é defesa em profundidade. */
export function sanitizeText(input: string, maxLen = 10000): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/on\w+\s*=\s*'[^']*'/gi, "")
    .replace(/javascript:/gi, "")
    .slice(0, maxLen);
}

/** Remove todas as tags HTML (para previews de texto puro). */
export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

export function isValidId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 200 && !id.includes("\0");
}

/** Garante que `child` está dentro de `root`. */
export function assertPathInside(root: string, child: string): boolean {
  const rootResolved = path.resolve(root) + path.sep;
  const childResolved = path.resolve(child);
  return childResolved === path.resolve(root) || childResolved.startsWith(rootResolved);
}

/** Nome de arquivo seguro (sem traversal, sem caracteres perigosos). */
export function safeFileName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_").replace(/\.{2,}/g, ".");
  return base.slice(0, 255) || "arquivo";
}

/* ---------- uploads ---------- */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const BLOCKED_EXTENSIONS = new Set([".exe", ".bat", ".cmd", ".sh", ".ps1", ".com", ".scr", ".msi", ".dll", ".jar", ".php", ".js", ".mjs", ".html", ".htm", ".svgz"]);

export function isSafeUploadExtension(name: string): boolean {
  const ext = path.extname(name).toLowerCase();
  return !BLOCKED_EXTENSIONS.has(ext);
}

/* ---------- proteção de segredos em logs ---------- */
const SENSITIVE_KEYS = /password|token|secret|key|authorization|cookie|session/i;
export function redactForLog(obj: unknown): unknown {
  if (obj == null || typeof obj !== "object") return obj;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEYS.test(k) ? "[redacted]" : v;
  }
  return out;
}
