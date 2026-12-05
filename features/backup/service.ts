import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import { db, getRawDb, getDbPath, checkpointDb, closeDb, schema } from "@/db";
import { insertNotification } from "@/features/notifications/notify";
import { recordActivity } from "@/lib/activity";
import { uid } from "@/lib/utils";
import { recordBackup } from "./index";

/* ------------------------------------------------------------------ *
 * Backup & Restauração
 *
 * Formato de backup (diretório):
 *   backups/lifeos-backup-<timestamp>/
 *     manifest.json      — metadados + checksums + contagem de tabelas/linhas
 *     database.sqlite    — cópia consistente do banco (WAL checkpoint)
 *     data.json          — dump JSON completo de todas as tabelas (relações preservadas por id/FK)
 *     files/             — cópia de data/uploads (arquivos anexados), quando existentes
 *
 * Opção de exportação simples: JSON único (data.json) e CSV por tabela.
 * ------------------------------------------------------------------ */

export const BACKUP_FORMAT_VERSION = 1;
export const DEFAULT_BACKUP_DIR = path.join(process.cwd(), "backups");

export type BackupManifest = {
  app: "LifeOS";
  formatVersion: number;
  createdAt: string;
  kind: string;
  tablesCount: number;
  rowsCount: number;
  filesCount: number;
  checksums: Record<string, string>;
  tables: Array<{ name: string; rows: number }>;
  appVersion?: string;
};

export function sha256(buf: Buffer | string): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function listTables(): string[] {
  const sqlite = getRawDb();
  const rows = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as Array<{ name: string }>;
  return rows.map((r) => r.name);
}

export function countAllRows(): { tablesCount: number; rowsCount: number; tables: Array<{ name: string; rows: number }> } {
  const sqlite = getRawDb();
  const names = listTables();
  const tables: Array<{ name: string; rows: number }> = [];
  let rowsCount = 0;
  for (const name of names) {
    const c = sqlite.prepare(`SELECT count(*) as c FROM "${name.replace(/"/g, '""')}"`).get() as { c: number };
    tables.push({ name, rows: c.c });
    rowsCount += c.c;
  }
  return { tablesCount: names.length, rowsCount, tables };
}

export function dumpAllTables(): Record<string, unknown[]> {
  const sqlite = getRawDb();
  const out: Record<string, unknown[]> = {};
  for (const name of listTables()) out[name] = sqlite.prepare(`SELECT * FROM "${name.replace(/"/g, '""')}"`).all() as unknown[];
  return out;
}

export function getBackupDir(custom?: string): string {
  const dir = custom && custom.trim() ? path.resolve(custom) : DEFAULT_BACKUP_DIR;
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function copyDir(src: string, dest: string): number {
  if (!fs.existsSync(src)) return 0;
  fs.mkdirSync(dest, { recursive: true });
  let n = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name); const d = path.join(dest, entry.name);
    if (entry.isDirectory()) n += copyDir(s, d);
    else { fs.copyFileSync(s, d); n++; }
  }
  return n;
}

function dirSize(dir: string): number {
  let size = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); size += e.isDirectory() ? dirSize(p) : fs.statSync(p).size; }
  return size;
}

/* ------------------------------------------------------------------ */

export type CreateBackupResult = { ok: true; path: string; id: string; manifest: BackupManifest } | { ok: false; error: string };

export async function createBackup(opts?: { kind?: BackupRow2["kind"]; location?: string; includeFiles?: boolean; notify?: boolean }): Promise<CreateBackupResult> {
  const kind = opts?.kind ?? "manual";
  try {
    const backupRoot = getBackupDir(opts?.location);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const dir = path.join(backupRoot, `lifeos-backup-${stamp}`);
    fs.mkdirSync(dir, { recursive: true });

    // 1) cópia consistente do banco
    checkpointDb();
    const dbSrc = getDbPath();
    const dbDest = path.join(dir, "database.sqlite");
    fs.copyFileSync(dbSrc, dbDest);

    // 2) dump JSON completo
    const data = dumpAllTables();
    const dataJson = JSON.stringify({ app: "LifeOS", formatVersion: BACKUP_FORMAT_VERSION, createdAt: new Date().toISOString(), tables: data }, null, 2);
    const dataPath = path.join(dir, "data.json");
    fs.writeFileSync(dataPath, dataJson);

    // 3) arquivos anexados
    let filesCount = 0;
    if (opts?.includeFiles !== false) {
      const uploads = path.join(process.cwd(), "data", "uploads");
      filesCount = copyDir(uploads, path.join(dir, "files"));
    }

    // 4) manifest com checksums
    const { tablesCount, rowsCount, tables } = countAllRows();
    const checksums: Record<string, string> = {
      "database.sqlite": sha256(fs.readFileSync(dbDest)),
      "data.json": sha256(dataJson),
    };
    const manifest: BackupManifest = {
      app: "LifeOS", formatVersion: BACKUP_FORMAT_VERSION, createdAt: new Date().toISOString(), kind,
      tablesCount, rowsCount, filesCount, checksums, tables, appVersion: "0.1.0",
    };
    fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));

    const sizeBytes = dirSize(dir);
    const id = recordBackup({ kind, format: "directory", path: dir, sizeBytes, checksum: checksums["database.sqlite"], tablesCount, rowsCount, filesCount, status: "ok", error: null });

    recordActivity({ type: "backup.created", title: "Backup criado", description: dir, href: "/settings/backup" });
    if (opts?.notify !== false) insertNotification({ category: "backup", title: "Backup realizado", body: `Backup salvo em ${dir}.`, href: "/settings/backup", dedupKey: `backup:ok:${id}` });

    return { ok: true, path: dir, id, manifest };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro desconhecido";
    try { recordBackup({ kind, format: "directory", path: "", sizeBytes: 0, checksum: null, tablesCount: 0, rowsCount: 0, filesCount: 0, status: "failed", error: msg }); } catch { /* noop */ }
    insertNotification({ category: "backup", title: "Falha no backup", body: msg, href: "/settings/backup" });
    return { ok: false, error: msg };
  }
}

type BackupRow2 = { kind: "manual" | "scheduled" | "pre_restore" | "auto" };

/* ---------- validação ---------- */

export type BackupValidation = {
  ok: boolean;
  errors: string[];
  warnings: string[];
  info?: { createdAt?: string; tablesCount?: number; rowsCount?: number; filesCount?: number; sizeBytes?: number; formatVersion?: number; tables?: Array<{ name: string; rows: number }> };
};

export function validateBackup(dir: string): BackupValidation {
  const errors: string[] = []; const warnings: string[] = [];
  try {
    if (!fs.existsSync(dir)) return { ok: false, errors: ["Caminho não encontrado."], warnings };
    const stat = fs.statSync(dir);
    if (!stat.isDirectory()) return { ok: false, errors: ["O backup selecionado não é um diretório."], warnings };

    const manifestPath = path.join(dir, "manifest.json");
    if (!fs.existsSync(manifestPath)) { errors.push("manifest.json ausente."); }
    let manifest: BackupManifest | null = null;
    if (errors.length === 0) {
      try { manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as BackupManifest; } catch { errors.push("manifest.json inválido (JSON)."); }
    }

    const dbPath = path.join(dir, "database.sqlite");
    if (!fs.existsSync(dbPath)) errors.push("database.sqlite ausente.");
    else {
      // verifica header SQLite
      const header = Buffer.alloc(16);
      const fd = fs.openSync(dbPath, "r"); fs.readSync(fd, header, 0, 16, 0); fs.closeSync(fd);
      if (header.toString("utf8", 0, 15) !== "SQLite format 3") errors.push("database.sqlite não é um arquivo SQLite válido.");
      // checksum
      if (manifest?.checksums?.["database.sqlite"]) {
        const actual = sha256(fs.readFileSync(dbPath));
        if (actual !== manifest.checksums["database.sqlite"]) errors.push("Checksum de database.sqlite não confere — arquivo corrompido ou alterado.");
      }
      // integridade SQLite + tabelas
      try {
        const tmp = new Database(dbPath, { readonly: true, fileMustExist: true });
        const integrity = tmp.prepare("PRAGMA integrity_check").get() as { integrity_check: string };
        if (integrity.integrity_check !== "ok") errors.push(`integrity_check: ${integrity.integrity_check}`);
        const tables = tmp.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as Array<{ name: string }>;
        if (tables.length === 0) errors.push("Banco sem tabelas.");
        tmp.close();
      } catch (e) { errors.push(`Não foi possível abrir o banco: ${e instanceof Error ? e.message : "erro"}`); }
    }

    const dataPath = path.join(dir, "data.json");
    if (!fs.existsSync(dataPath)) warnings.push("data.json ausente (dump JSON).");
    else { try { JSON.parse(fs.readFileSync(dataPath, "utf8")); } catch { errors.push("data.json inválido."); } }

    const filesDir = path.join(dir, "files");
    if (!fs.existsSync(filesDir)) warnings.push("Sem pasta files/ (nenhum anexo incluído).");

    return {
      ok: errors.length === 0, errors, warnings,
      info: {
        createdAt: manifest?.createdAt, tablesCount: manifest?.tablesCount, rowsCount: manifest?.rowsCount,
        filesCount: manifest?.filesCount, sizeBytes: dirSize(dir), formatVersion: manifest?.formatVersion, tables: manifest?.tables,
      },
    };
  } catch (e) {
    return { ok: false, errors: [`Erro ao validar: ${e instanceof Error ? e.message : "erro"}`], warnings };
  }
}

/* ---------- restauração ---------- */

export type RestoreResult = { ok: true; safetyBackup: string } | { ok: false; error: string };

export async function restoreBackup(dir: string, opts: { confirmed: boolean }): Promise<RestoreResult> {
  // exige confirmação explícita — nunca sobrescreve sem confirmar
  if (!opts.confirmed) return { ok: false, error: "Restauração exige confirmação explícita." };

  // valida antes de tocar nos dados
  const validation = validateBackup(dir);
  if (!validation.ok) return { ok: false, error: `Backup inválido: ${validation.errors.join("; ")}` };

  try {
    // backup de segurança do estado atual antes de sobrescrever
    let safetyPath = "";
    try { const safety = await createBackup({ kind: "pre_restore", notify: false }); if (safety.ok) safetyPath = safety.path; } catch { /* noop */ }

    // fecha conexão e substitui arquivo atomicamente
    closeDb();
    const dbPath = getDbPath();
    const srcDb = path.join(dir, "database.sqlite");
    // remove WAL/SHM órfãos
    for (const ext of ["-wal", "-shm"]) { try { fs.unlinkSync(dbPath + ext); } catch { /* noop */ } }
    // copia para arquivo temporário, verifica checksum + integridade, renomeia (atômico)
    const tmpPath = dbPath + ".restore-tmp";
    fs.copyFileSync(srcDb, tmpPath);
    const srcSum = sha256(fs.readFileSync(srcDb)); const tmpSum = sha256(fs.readFileSync(tmpPath));
    if (srcSum !== tmpSum) { try { fs.unlinkSync(tmpPath); } catch { /* noop */ } return { ok: false, error: "Checksum divergente ao copiar o backup." }; }
    {
      const v = new Database(tmpPath, { readonly: true, fileMustExist: true });
      const integrity = v.prepare("PRAGMA integrity_check").get() as { integrity_check: string };
      v.close();
      if (integrity.integrity_check !== "ok") { try { fs.unlinkSync(tmpPath); } catch { /* noop */ } return { ok: false, error: `Integridade do backup falhou: ${integrity.integrity_check}` }; }
    }
    fs.renameSync(tmpPath, dbPath);
    for (const ext of ["-wal", "-shm"]) { try { fs.unlinkSync(dbPath + ext); } catch { /* noop */ } }

    // restaura arquivos anexados
    const filesSrc = path.join(dir, "files");
    if (fs.existsSync(filesSrc)) {
      const uploads = path.join(process.cwd(), "data", "uploads");
      copyDir(filesSrc, uploads);
    }

    // reabre conexão da aplicação (dispara migrations se necessário) e checkpointa
    getRawDb();
    checkpointDb();

    // registra evento na nova base (best-effort)
    try { recordActivity({ type: "backup.restored", title: "Backup restaurado", description: dir }); } catch { /* noop */ }
    insertNotification({ category: "backup", title: "Backup restaurado", body: `Dados restaurados de ${dir}. Backup de segurança salvo em ${safetyPath}.`, href: "/settings/backup" });

    return { ok: true, safetyBackup: safetyPath };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Erro na restauração." };
  }
}

/* ---------- exportação CSV ---------- */

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function tableToCsv(table: string): string {
  const sqlite = getRawDb();
  const safe = table.replace(/[^a-zA-Z0-9_]/g, "");
  const rows = sqlite.prepare(`SELECT * FROM "${safe}"`).all() as Array<Record<string, unknown>>;
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  const header = cols.join(",");
  const lines = rows.map((r) => cols.map((c) => csvEscape(r[c])).join(","));
  return [header, ...lines].join("\r\n");
}

export function listTableNames(): string[] { return listTables(); }

export function exportAllJson(): string {
  return JSON.stringify({ app: "LifeOS", formatVersion: BACKUP_FORMAT_VERSION, createdAt: new Date().toISOString(), tables: dumpAllTables() }, null, 2);
}

/** CSV das movimentações financeiras */
export function exportTransactionsCsv(): string {
  const sqlite = getRawDb();
  const rows = sqlite.prepare("SELECT * FROM finance_transactions ORDER BY date DESC").all() as Array<Record<string, unknown>>;
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => csvEscape(r[c])).join(","))].join("\r\n");
}

void db; void schema; void uid;
