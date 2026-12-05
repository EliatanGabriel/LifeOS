"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { HardDrive, Download, Upload, FileJson, FileSpreadsheet, Loader2, ShieldCheck, RotateCcw, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { createBackupAction, validateBackupAction, restoreBackupAction, setBackupLocationAction } from "../actions";
import type { BackupRow } from "../index";

export function BackupManager({ backups, lastBackupAt, defaultLocation, tables }: { backups: BackupRow[]; lastBackupAt: string | null; defaultLocation: string; tables: string[] }) {
  const router = useRouter(); const { toast } = useToast();
  const [location, setLocation] = React.useState(defaultLocation);
  const [includeFiles, setIncludeFiles] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [validation, setValidation] = React.useState<{ ok: boolean; errors: string[]; warnings: string[]; info?: { createdAt?: string; tablesCount?: number; rowsCount?: number; filesCount?: number; sizeBytes?: number; formatVersion?: number } } | null>(null);
  const [restorePath, setRestorePath] = React.useState("");
  const [confirmed, setConfirmed] = React.useState(false);

  async function create() { setBusy(true); const r = await createBackupAction(location, includeFiles); setBusy(false); if (r.ok) { toast({ type: "success", title: "Backup criado", description: r.path }); router.refresh(); } else toast({ type: "error", title: "Falha no backup", description: r.error }); }
  async function saveLocation() { const r = await setBackupLocationAction(location); if (r.ok) toast({ type: "success", title: "Local salvo", description: r.message }); else toast({ type: "error", title: r.error ?? "Erro" }); }
  async function validate(path: string) { const r = await validateBackupAction(path); setSelected(path); setValidation(r.validation); }
  async function restore() {
    if (!restorePath) { toast({ type: "warning", title: "Selecione um backup" }); return; }
    if (!confirmed) { toast({ type: "warning", title: "Confirme", description: "Marque a confirmação antes de restaurar." }); return; }
    setBusy(true); const r = await restoreBackupAction(restorePath, confirmed); setBusy(false);
    if (r.ok) { toast({ type: "success", title: "Backup restaurado", description: r.message }); setConfirmed(false); router.refresh(); } else toast({ type: "error", title: "Restauração falhou", description: r.error });
  }

  return (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle className="text-base">Backup manual</CardTitle><CardDescription>Cria cópia do banco + dump JSON + arquivos anexados + manifest com checksums. Nunca sobrescreve sem confirmação.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <label className="block text-sm">Local de armazenamento<input value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm font-mono" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeFiles} onChange={(e) => setIncludeFiles(e.target.checked)} className="size-4" />Incluir arquivos anexados</label>
          <div className="flex flex-wrap gap-2">
            <Button onClick={create} disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <HardDrive className="size-4" />}Criar backup</Button>
            <Button variant="outline" onClick={saveLocation}>Salvar local</Button>
          </div>
          <p className="text-xs text-muted-foreground">Último backup: {lastBackupAt ? lastBackupAt.slice(0, 16).replace("T", " ") : "nenhum"}. Sistema local: backups salvos em <code className="rounded bg-muted px-1">{defaultLocation}</code>.</p>
        </CardContent></Card>

      {/* Exportação */}
      <Card><CardHeader><CardTitle className="text-base">Exportação</CardTitle><CardDescription>JSON completo + CSV por tabela/movimentações.</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <a href="/api/backup/export" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><FileJson className="size-4" />Exportar tudo (JSON)</a>
            <a href="/api/backup/csv?table=finance_transactions" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><FileSpreadsheet className="size-4" />Movimentações (CSV)</a>
          </div>
          <details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">Exportar tabela específica (CSV)</summary><div className="mt-2 flex flex-wrap gap-1.5">{tables.map((t) => <a key={t} href={`/api/backup/csv?table=${encodeURIComponent(t)}`} className="rounded bg-muted px-2 py-1 text-xs hover:bg-accent">{t}</a>)}</div></details>
        </CardContent></Card>

      {/* Histórico */}
      <Card><CardHeader><CardTitle className="text-base">Histórico de backups</CardTitle></CardHeader>
        <CardContent className="space-y-1.5">{backups.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum backup ainda.</p> : backups.map((b) => (
          <div key={b.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs">
            <div className="min-w-0"><div className="flex items-center gap-1.5">{b.status === "ok" ? <CheckCircle2 className="size-3.5 text-emerald-600" /> : <AlertTriangle className="size-3.5 text-destructive" />}<span className="truncate font-medium">{b.kind}</span></div><p className="mt-0.5 truncate text-muted-foreground">{b.createdAt.slice(0, 16).replace("T", " ")} · {b.rowsCount} linhas · {(b.sizeBytes / 1024).toFixed(0)} KB · {b.tablesCount} tabelas</p><p className="truncate text-[10px] text-muted-foreground">{b.path}</p></div>
            <Button variant="outline" size="sm" onClick={() => { setRestorePath(b.path); validate(b.path); }}>Validar</Button>
          </div>
        ))}</CardContent></Card>

      {/* Validação */}
      {selected && validation ? <ValidationCard v={validation} /> : null}

      {/* Restauração */}
      <Card className="border-amber-500/30"><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><RotateCcw className="size-4 text-amber-600" />Restaurar</CardTitle><CardDescription>Selecione um backup. Validamos integridade antes. Um backup de segurança do estado atual é criado automaticamente. <strong>Nunca sobrescrevemos sem confirmação.</strong></CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <label className="block text-sm">Caminho do backup<input value={restorePath} onChange={(e) => setRestorePath(e.target.value)} placeholder={`${defaultLocation}/lifeos-backup-...`} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm font-mono" /></label>
          <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => validate(restorePath)} disabled={!restorePath}><ShieldCheck className="size-4" />Validar integridade</Button></div>
          <label className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="size-4" /><span>Confirmo que quero <strong>sobrescrever meus dados atuais</strong> com este backup. (Um backup de segurança será criado.)</span></label>
          <Button variant="destructive" onClick={restore} disabled={busy || !restorePath || !confirmed}>{busy ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}Restaurar backup</Button>
        </CardContent></Card>
    </div>
  );
}

function ValidationCard({ v }: { v: { ok: boolean; errors: string[]; warnings: string[]; info?: { createdAt?: string; tablesCount?: number; rowsCount?: number; filesCount?: number; sizeBytes?: number; formatVersion?: number } } }) {
  return <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2">{v.ok ? <CheckCircle2 className="size-4 text-emerald-600" /> : <AlertTriangle className="size-4 text-destructive" />}Validação de integridade</CardTitle></CardHeader>
    <CardContent className="space-y-2 text-sm">
      {v.ok ? <p className="text-emerald-600">Backup íntegro e pronto para restauração.</p> : <ul className="space-y-1 text-destructive">{v.errors.map((e, i) => <li key={i}>• {e}</li>)}</ul>}
      {v.warnings.length > 0 ? <ul className="space-y-1 text-amber-600">{v.warnings.map((w, i) => <li key={i}>• {w}</li>)}</ul> : null}
      {v.info ? <div className="rounded-lg bg-muted/50 p-2 text-xs text-muted-foreground"><p>Criado: {v.info.createdAt?.slice(0, 16).replace("T", " ") ?? "?"} · {v.info.tablesCount ?? "?"} tabelas · {v.info.rowsCount ?? "?"} linhas · {v.info.filesCount ?? 0} arquivos · {((v.info.sizeBytes ?? 0) / 1024).toFixed(0)} KB · formato v{v.info.formatVersion ?? "?"}</p></div> : null}
    </CardContent></Card>;
}
