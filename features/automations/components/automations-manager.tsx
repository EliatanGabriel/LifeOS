"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Power, Zap, AlertTriangle, CheckCircle2, Loader2, RefreshCw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { createAutomationAction, updateAutomationAction, toggleAutomationAction, deleteAutomationAction, runScheduledChecksAction } from "../actions";
import { AUTOMATION_EVENTS, AUTOMATION_EVENT_LABEL, AUTOMATION_ACTIONS, AUTOMATION_ACTION_LABEL } from "../events";
import type { AutomationRow, AutomationRunRow } from "../queries";

type FormState = { name: string; description: string; enabled: boolean; triggerType: "event" | "schedule"; event: string; conditions: string; actionType: string; actionConfig: string };
const empty: FormState = { name: "", description: "", enabled: true, triggerType: "event", event: "task.due_soon", conditions: "", actionType: "notify", actionConfig: "" };

export function AutomationsManager({ automations, runs, stats, achievements }: {
  automations: AutomationRow[]; runs: AutomationRunRow[];
  stats: { total: number; enabled: number; runs: number; failed: number };
  achievements: Array<{ id: string; title: string; achievedAt: string }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = React.useState<FormState>({ ...empty });
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [showForm, setShowForm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const payload = { ...form };
    const res = editingId ? await updateAutomationAction(editingId, payload) : await createAutomationAction(payload);
    setBusy(false);
    if (res.ok) { toast({ type: "success", title: editingId ? "Automação atualizada" : "Automação criada" }); setForm({ ...empty }); setEditingId(null); setShowForm(false); router.refresh(); }
    else toast({ type: "error", title: "Erro", description: res.error });
  }

  async function runChecks() { const r = await runScheduledChecksAction(); toast({ type: r.ok ? "success" : "error", title: r.ok ? "Verificação executada" : "Erro", description: r.ok ? `${(r as { events?: number }).events ?? 0} eventos processados.` : undefined }); router.refresh(); }

  return (
    <div className="space-y-6">
      {/* stats */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Automações" value={stats.total} />
        <Stat label="Ativas" value={stats.enabled} />
        <Stat label="Execuções" value={stats.runs} />
        <Stat label="Falhas" value={stats.failed} danger={stats.failed > 0} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => { setShowForm((v) => !v); setEditingId(null); setForm({ ...empty }); }}><Plus className="size-4" />Nova automação</Button>
        <Button variant="outline" onClick={runChecks}><RefreshCw className="size-4" />Executar verificação agora</Button>
      </div>

      {showForm ? (
        <Card><CardContent className="space-y-3 p-4">
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2">Nome<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm" required /></label>
            <label className="text-sm sm:col-span-2">Descrição<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm" /></label>
            <label className="text-sm">Gatilho (QUANDO)
              <select value={form.event} onChange={(e) => setForm({ ...form, event: e.target.value })} className="mt-1 w-full rounded-lg border bg-background px-2 py-2 text-sm">
                {AUTOMATION_EVENTS.map((ev) => <option key={ev} value={ev}>{AUTOMATION_EVENT_LABEL[ev] ?? ev}</option>)}
              </select>
            </label>
            <label className="text-sm">Ação (EXECUTAR)
              <select value={form.actionType} onChange={(e) => setForm({ ...form, actionType: e.target.value })} className="mt-1 w-full rounded-lg border bg-background px-2 py-2 text-sm">
                {AUTOMATION_ACTIONS.map((a) => <option key={a} value={a}>{AUTOMATION_ACTION_LABEL[a] ?? a}</option>)}
              </select>
            </label>
            <label className="text-sm sm:col-span-2">Condições (JSON, opcional)<input value={form.conditions} onChange={(e) => setForm({ ...form, conditions: e.target.value })} placeholder='{"daysBefore":1} ou {"thresholdPercent":80}' className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm font-mono" /></label>
            <label className="text-sm sm:col-span-2">Configuração da ação (JSON, opcional)<input value={form.actionConfig} onChange={(e) => setForm({ ...form, actionConfig: e.target.value })} placeholder='{"category":"task_due","title":"...","body":"..."}' className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm font-mono" /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="size-4" />Ativa</label>
            <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancelar</Button><Button type="submit" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : null}{editingId ? "Salvar" : "Criar"}</Button></div>
          </form>
        </CardContent></Card>
      ) : null}

      {/* lista */}
      <div className="space-y-2">
        {automations.length === 0 ? <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Nenhuma automação.</p> : automations.map((a) => (
          <Card key={a.id} className={a.enabled ? "" : "opacity-60"}><CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2"><Zap className="size-4 shrink-0 text-primary" /><p className="font-medium truncate">{a.name}</p>{!a.enabled ? <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Inativa</span> : null}</div>
              <p className="mt-1 text-xs text-muted-foreground"><strong>QUANDO</strong> {AUTOMATION_EVENT_LABEL[a.event] ?? a.event} <strong>→</strong> {AUTOMATION_ACTION_LABEL[a.actionType] ?? a.actionType}</p>
              {a.description ? <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{a.description}</p> : null}
              <p className="mt-1 text-[11px] text-muted-foreground">{a.runCount} execução(ões){a.lastRunAt ? ` · última ${a.lastRunAt.slice(0, 16).replace("T", " ")}` : ""}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button title={a.enabled ? "Desativar" : "Ativar"} onClick={async () => { await toggleAutomationAction(a.id); router.refresh(); }} className={`rounded p-1.5 ${a.enabled ? "text-emerald-600 hover:bg-emerald-500/10" : "text-muted-foreground hover:bg-accent"}`}><Power className="size-4" /></button>
              <button title="Editar" onClick={() => { setEditingId(a.id); setShowForm(true); setForm({ name: a.name, description: a.description ?? "", enabled: a.enabled, triggerType: a.triggerType, event: a.event, conditions: a.conditions ?? "", actionType: a.actionType, actionConfig: a.actionConfig ?? "" }); }} className="rounded p-1.5 hover:bg-accent"><Pencil className="size-4" /></button>
              <button title="Excluir" onClick={async () => { if (confirm("Excluir automação?")) { await deleteAutomationAction(a.id); router.refresh(); } }} className="rounded p-1.5 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
            </div>
          </CardContent></Card>
        ))}
      </div>

      {/* histórico */}
      <Card><CardHeader><CardTitle className="text-base">Histórico de execuções</CardTitle><CardDescription>Identifica falhas; duplicatas são ignoradas.</CardDescription></CardHeader>
        <CardContent className="space-y-1.5">
          {runs.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma execução ainda.</p> : runs.map((r) => (
            <div key={r.id} className="flex items-start gap-2 rounded-lg border px-3 py-2 text-xs">
              {r.status === "success" ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" /> : r.status === "failed" ? <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-destructive" /> : <span className="mt-0.5 size-3.5 shrink-0 rounded-full bg-muted" />}
              <div className="min-w-0 flex-1"><p className="truncate">{r.message ?? r.event}{r.error ? ` — ${r.error}` : ""}</p><p className="text-[10px] text-muted-foreground">{AUTOMATION_EVENT_LABEL[r.event] ?? r.event} · {r.startedAt.slice(0, 16).replace("T", " ")} · {r.status}</p></div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* conquistas */}
      {achievements.length > 0 ? <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Trophy className="size-4 text-amber-600" />Conquistas</CardTitle></CardHeader>
        <CardContent className="space-y-1.5">{achievements.map((a) => <div key={a.id} className="rounded-lg border px-3 py-2 text-sm">{a.title}<span className="ml-2 text-[10px] text-muted-foreground">{a.achievedAt.slice(0, 10)}</span></div>)}</CardContent></Card> : null}
    </div>
  );
}

function Stat({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className={`mt-1 text-2xl font-semibold ${danger ? "text-destructive" : ""}`}>{value}</p></CardContent></Card>;
}
