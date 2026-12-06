"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bot, User, TrendingUp, TrendingDown, Minus, Save, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { setWheelAreaModeAction, setWheelAreaDimensionAction, setWheelAreaWeightsAction, setWheelAreaManualScoreAction, recordWheelScoreSnapshotAction } from "../actions";
import { AUTO_DIMENSIONS, type WheelWeights, type SourceKey } from "../scoring";
import type { WheelAreaView } from "../queries";

const DIM_LABEL: Record<string, string> = { study: "Estudos", career: "Carreira", finance: "Finanças", health: "Saúde", personal: "Desenvolvimento pessoal", projects: "Projetos", productivity: "Produtividade" };
const SRC_LABEL: Record<SourceKey, string> = { goals: "Metas", milestones: "Marcos", projects: "Projetos", tasks: "Tarefas", habits: "Hábitos", consistency: "Consistência", finance: "Finanças" };
const SRC_KEYS: SourceKey[] = ["goals", "milestones", "projects", "tasks", "habits", "consistency", "finance"];

export function WheelSmartPanel({ views, history = [] }: { views: WheelAreaView[]; history?: Array<{ areaId: string; items: Array<{ id: string; score: number; previousScore: number | null; delta: number | null; kind: string; mode: string; reason: string | null; createdAt: string }> }> }) {
  const router = useRouter(); const [pending, startTransition] = React.useTransition(); const [selected, setSelected] = React.useState<string | null>(null);
  const sel = views.find((v) => v.areaId === selected) ?? null;
  const run = (fn: () => Promise<unknown>) => startTransition(async () => { await fn(); router.refresh(); });

  return (
    <Card>
      <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Bot className="size-4" />Pontuação inteligente (0–100)</CardTitle><CardDescription>Híbrido: manual ou automático por área. Auto usa dados reais com regras transparentes; não sobrescreve avaliações manuais.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {views.map((v) => {
            const Trend = v.trend === "up" ? TrendingUp : v.trend === "down" ? TrendingDown : Minus;
            return (
              <button key={v.areaId} onClick={() => setSelected(v.areaId === selected ? null : v.areaId)} className={`rounded-lg border p-3 text-left transition-colors hover:bg-muted/40 ${selected === v.areaId ? "border-primary bg-primary/5" : ""}`}>
                <div className="flex items-center justify-between gap-2"><span className="inline-flex min-w-0 items-center gap-2 text-sm font-medium"><span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: v.color }} /><span className="truncate">{v.areaName}</span></span><span className="shrink-0 text-lg font-semibold tabular-nums">{v.score100}</span></div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className={`inline-flex items-center gap-1 rounded px-1 py-0.5 ${v.mode === "auto" ? "bg-primary/10 text-primary" : "bg-muted"}`}>{v.mode === "auto" ? <Bot className="size-3" /> : <User className="size-3" />}{v.mode === "auto" ? "auto" : "manual"}</span>
                  <span className={`inline-flex items-center gap-0.5 ${v.trend === "up" ? "text-emerald-600" : v.trend === "down" ? "text-rose-600" : ""}`}><Trend className="size-3" />{v.delta !== null ? `${v.delta > 0 ? "+" : ""}${v.delta}` : "—"}</span>
                  <span className="truncate">{v.reason}</span>
                </div>
              </button>
            );
          })}
        </div>
        {sel ? <Detail key={sel.areaId} v={sel} pending={pending} run={run} history={history.find((h) => h.areaId === sel.areaId)?.items ?? []} /> : null}
      </CardContent>
    </Card>
  );
}

function Detail({ v, pending, run, history }: { v: WheelAreaView; pending: boolean; run: (fn: () => Promise<unknown>) => void; history: Array<{ id: string; score: number; previousScore: number | null; delta: number | null; kind: string; mode: string; reason: string | null; createdAt: string }> }) {
  const [manual, setManual] = React.useState(v.manualScore100 ?? v.score100);
  const [weights, setWeights] = React.useState<WheelWeights>({ ...v.weights });

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div className="flex items-center justify-between"><p className="text-sm font-semibold">{v.areaName}</p><span className="text-xs text-muted-foreground">{v.dimension ? DIM_LABEL[v.dimension] ?? v.dimension : "sem dimensão automática"}</span></div>

      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border p-0.5"><button onClick={() => run(() => setWheelAreaModeAction(v.areaId, "manual"))} disabled={pending} className={`rounded-md px-3 py-1.5 text-xs ${v.mode === "manual" ? "bg-primary text-primary-foreground" : ""}`}><User className="mr-1 inline size-3" />Manual</button><button onClick={() => run(() => setWheelAreaModeAction(v.areaId, "auto"))} disabled={pending || !v.autoCapable} className={`rounded-md px-3 py-1.5 text-xs ${v.mode === "auto" ? "bg-primary text-primary-foreground" : ""}`}><Bot className="mr-1 inline size-3" />Automático</button></div>
        {!v.autoCapable ? <span className="text-[11px] text-muted-foreground">sem relação lógica com dados → manual</span> : null}
      </div>

      <label className="block text-xs">Dimensão automática
        <select value={v.dimension ?? ""} onChange={(e) => run(() => setWheelAreaDimensionAction(v.areaId, e.target.value || null))} className="mt-1 w-full rounded-lg border bg-background px-2 py-1.5 text-sm"><option value="">Detectar pelo nome</option>{AUTO_DIMENSIONS.map((d) => <option key={d} value={d}>{DIM_LABEL[d]}</option>)}</select>
      </label>

      <div className="space-y-1">
        <p className="text-xs font-medium">Nota manual (0–100)</p>
        <div className="flex items-center gap-2"><input type="number" min={0} max={100} value={manual} onChange={(e) => setManual(Number(e.target.value))} className="w-24 rounded-lg border bg-background px-2 py-1.5 text-sm" /><Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setWheelAreaManualScoreAction(v.areaId, manual))}><Save className="size-3.5" />Salvar</Button><Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setWheelAreaManualScoreAction(v.areaId, null))} title="Voltar à nota legada"><RotateCcw className="size-3.5" /></Button></div>
        <p className="text-[10px] text-muted-foreground">Manual salvo separado; não sobrescreve avaliações <code>wheel_scores</code>. Auto não sobrescreve manual.</p>
      </div>

      {v.auto ? (
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1 text-xs font-medium"><SlidersHorizontal className="size-3" />Critérios &amp; fontes (motivo)</p>
          {v.auto.components.length === 0 ? <p className="text-xs text-muted-foreground">Sem dados reais suficientes nessa área.</p> : v.auto.components.map((c) => (
            <div key={c.key} className="text-[11px]"><div className="flex justify-between"><span>{c.label} · {c.score}/100 · peso {Math.round(c.weight)}%</span></div><div className="h-1 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${c.score}%` }} /></div><p className="text-muted-foreground">{c.detail}</p></div>
          ))}
          {v.auto.reasons.length > 0 ? <p className="text-[11px] text-muted-foreground">Motivo: {v.auto.reasons.join(" · ")}</p> : null}
          <details className="text-[11px]"><summary className="cursor-pointer text-muted-foreground">Configurar importância das fontes</summary>
            <div className="mt-2 space-y-1">{SRC_KEYS.filter((k) => v.dimension === "finance" || k !== "finance").map((k) => (<label key={k} className="flex items-center justify-between gap-2">{SRC_LABEL[k]}<input type="number" min={0} max={100} value={weights[k] ?? 0} onChange={(e) => setWeights((w) => ({ ...w, [k]: Number(e.target.value) }))} className="w-16 rounded border bg-background px-1 py-0.5" /></label>))}<Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setWheelAreaWeightsAction(v.areaId, weights))}>Salvar pesos</Button></div>
          </details>
        </div>
      ) : null}

      <div className="flex items-center justify-between"><Button size="sm" disabled={pending} onClick={() => run(() => recordWheelScoreSnapshotAction(v.areaId, v.mode === "auto" ? "auto" : "manual"))}>Registrar no histórico</Button></div>
      {history.length > 0 ? <ul className="max-h-40 space-y-1 overflow-auto text-[11px]"><li className="font-medium text-muted-foreground">Histórico</li>{history.map((h) => (<li key={h.id} className="flex justify-between gap-2 border-t pt-1"><span className="tabular-nums">{h.previousScore ?? "—"} → {h.score}{h.delta !== null ? ` (${h.delta > 0 ? "+" : ""}${h.delta})` : ""}</span><span className="truncate text-muted-foreground">{h.reason ?? h.kind}</span><span className="shrink-0 text-muted-foreground">{h.createdAt.slice(0, 10)}</span></li>))}</ul> : null}
    </div>
  );
}
