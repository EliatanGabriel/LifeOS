"use client";
import { useState, useTransition } from "react";
import { Plus, Pencil, ChevronRight, Hash, Gauge, CircleCheck, Target } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { createGoalAction, updateGoalAction, deleteGoalAction } from "../actions";
import { cn, formatDateBR } from "@/lib/utils";
import { goalRemaining, isGoalOverdue } from "../utils";
import { GOAL_TYPE_META, GOAL_TYPE_LABELS, goalTypeOf, storedMetricType, type GoalType } from "../progress";

type StoredMetric = "completion" | "numeric" | "boolean";
type GoalRow = { goal: { id: string; title: string; description: string | null; motivation: string | null; horizon: "short" | "medium" | "long"; status: "active" | "paused" | "done" | "archived"; priority: "low" | "medium" | "high" | "urgent"; targetDate: string | null; metricType: StoredMetric; unit: string | null; startValue: number; targetValue: number; currentValue: number; progressPercent: number; areaId: string | null; startDate: string | null }; areaName: string | null; areaColor: string | null; milestonesTotal?: number; milestonesDone?: number; projectsCount?: number; tasksCount?: number; tasksDoneCount?: number; lastUpdateAt?: string | null };
type Area = { id: string; name: string };
const statusLabel = { active: "Ativa", paused: "Pausada", done: "Concluída", archived: "Arquivada" } as const;

const TYPE_ICON: Record<GoalType, typeof Target> = { completion: CircleCheck, numeric: Hash, progress: Gauge };

export function GoalsClient({ goals, areas }: { goals: GoalRow[]; areas: Area[] }) {
  const [filter, setFilter] = useState("active");
  const visible = goals.filter((g) => (filter === "all" ? true : g.goal.status === filter));
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">{(["active", "done", "paused", "archived", "all"] as const).map((k) => <button key={k} onClick={() => setFilter(k)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", filter === k ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground hover:text-foreground")}>{k === "all" ? "Todas" : statusLabel[k]}</button>)}</div>
        <GoalDialog areas={areas} />
      </div>
      {visible.length === 0 ? <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Nenhuma meta aqui. Crie uma meta para transformar objetivos em plano.</div> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map(({ goal: g, areaName, areaColor, milestonesTotal, milestonesDone, projectsCount, tasksCount, tasksDoneCount }) => {
            const type = goalTypeOf(g.metricType);
            const TypeIcon = TYPE_ICON[type];
            return (
              <Card key={g.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base truncate"><Link href={`/goals/${g.id}`} className="hover:underline">{g.title}</Link></CardTitle>
                      <CardDescription className="line-clamp-2">{g.description || g.motivation || "Sem descrição"}</CardDescription>
                    </div>
                    <GoalDialog areas={areas} goal={g} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="text-[10px] inline-flex items-center gap-1"><TypeIcon className="size-3" />{GOAL_TYPE_LABELS[type]}</Badge>
                    <Badge variant="outline" className="text-[10px]">{statusLabel[g.status]}</Badge>
                    {areaName && <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"><span className="size-2 rounded-full" style={{ backgroundColor: areaColor ?? "#64748b" }} />{areaName}</span>}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Progresso</span><span className="tabular-nums">{g.progressPercent}%</span></div>
                    <div className="h-2 rounded-full bg-muted" role="progressbar" aria-valuenow={g.progressPercent} aria-valuemin={0} aria-valuemax={100}><div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, g.progressPercent))}%` }} /></div>
                    {type === "numeric" && <p className="mt-1 text-[11px] text-muted-foreground">{formatNum(g.currentValue)} / {formatNum(g.targetValue)} {g.unit ?? ""}</p>}
                    {type === "completion" && <p className="mt-1 text-[11px] font-medium text-muted-foreground">{g.status === "done" ? "Concluída" : "Pendente"}</p>}
                    <p className="mt-1 text-[11px] font-medium text-muted-foreground">{goalRemaining(g).label}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span>{g.startDate ? `Início ${formatDateBR(g.startDate)}` : "Sem início"}</span><span>·</span><span>{g.targetDate ? `Prazo ${formatDateBR(g.targetDate)}` : "Sem prazo"}</span>
                    {isGoalOverdue(g) && <span className="rounded bg-rose-500/10 px-1.5 py-0.5 font-medium text-rose-600">Atrasada</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    {(milestonesTotal ?? 0) > 0 ? <span>Etapas {milestonesDone ?? 0}/{milestonesTotal}</span> : null}
                    {(tasksCount ?? 0) > 0 ? <span>Tarefas {tasksDoneCount ?? 0}/{tasksCount}</span> : null}
                    {(projectsCount ?? 0) > 0 ? <span>Projetos {projectsCount}</span> : null}
                  </div>
                  <div className="flex items-center justify-end text-xs text-muted-foreground"><Link href={`/goals/${g.id}`} className="inline-flex items-center gap-1 text-primary hover:underline">Abrir <ChevronRight className="size-3.5" /></Link></div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function formatNum(n: number): string { return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100); }

function TypePicker({ value, onChange }: { value: GoalType; onChange: (t: GoalType) => void }) {
  return (
    <div className="space-y-2">
      <Label>Tipo de meta</Label>
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Tipo de meta">
        {(["completion", "numeric", "progress"] as GoalType[]).map((t) => {
          const meta = GOAL_TYPE_META[t];
          const Icon = TYPE_ICON[t];
          const active = value === t;
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(t)}
              className={cn(
                "flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors",
                active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50",
              )}
            >
              <span className={cn("flex size-8 items-center justify-center rounded-lg", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}><Icon className="size-4" /></span>
              <span className="text-sm font-medium">{meta.label}</span>
              <span className="text-[11px] leading-snug text-muted-foreground">{meta.description}</span>
              <span className="mt-0.5 text-[10px] text-muted-foreground/80">Ex.: {meta.examples.slice(0, 2).join(", ")}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GoalDialog({ areas, goal }: { areas: Area[]; goal?: GoalRow["goal"] }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"active" | "paused" | "done" | "archived">(goal?.status ?? "active");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">(goal?.priority ?? "medium");
  const [areaId, setAreaId] = useState(goal?.areaId ?? "none");
  const [type, setType] = useState<GoalType>(goal ? goalTypeOf(goal.metricType) : "completion");

  function onSubmit(fd: FormData) {
    setError(null);
    if (goal) fd.set("id", goal.id);
    fd.set("status", status);
    fd.set("priority", priority);
    fd.set("areaId", areaId === "none" ? "" : areaId);
    fd.set("metricType", storedMetricType(type));
    // não envia horizonte nem "progresso atual (%)"; valores específicos só para mensurável
    if (type !== "numeric") {
      // garante que campos de valor não sejam enviados/resetados
      fd.delete("startValue"); fd.delete("targetValue"); fd.delete("currentValue"); fd.delete("unit");
    }
    startTransition(async () => { const r = goal ? await updateGoalAction(fd) : await createGoalAction(fd); if (!r.ok) { setError(r.error); return; } setOpen(false); });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={goal ? <Button variant="ghost" size="icon" className="size-8 text-muted-foreground"><Pencil className="size-4" /></Button> : <Button><Plus className="size-4" />Nova meta</Button>} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{goal ? "Editar meta" : "Nova meta"}</DialogTitle></DialogHeader>
        <form action={onSubmit} className="space-y-5">
          {/* Campos gerais */}
          <div className="space-y-2"><Label>Título *</Label><Input name="title" defaultValue={goal?.title ?? ""} required maxLength={160} placeholder="Ex.: Ler 20 livros" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={goal?.description ?? ""} rows={2} placeholder="Detalhes da meta" /></div>
            <div className="space-y-2"><Label>Motivação</Label><Textarea name="motivation" defaultValue={goal?.motivation ?? ""} rows={2} placeholder="Por que isso importa?" /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Prioridade</Label><Select value={priority} onValueChange={(v) => v && setPriority(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="low">Baixa</SelectItem><SelectItem value="medium">Média</SelectItem><SelectItem value="high">Alta</SelectItem><SelectItem value="urgent">Urgente</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Área da vida</Label><Select value={areaId} onValueChange={(v) => v && setAreaId(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sem área</SelectItem>{areas.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Data de início</Label><Input name="startDate" type="date" defaultValue={goal?.startDate ?? ""} /></div>
            <div className="space-y-2"><Label>Prazo</Label><Input name="targetDate" type="date" defaultValue={goal?.targetDate ?? ""} /></div>
          </div>

          {/* Seletor visual de tipo */}
          <TypePicker value={type} onChange={setType} />

          {/* Campos específicos do tipo mensurável */}
          {type === "numeric" ? (
            <div className="grid gap-4 rounded-xl border border-border/60 bg-muted/20 p-3 sm:grid-cols-2">
              <div className="space-y-2"><Label>Valor inicial</Label><Input name="startValue" type="number" step="any" defaultValue={goal?.startValue ?? 0} /></div>
              <div className="space-y-2"><Label>Valor desejado</Label><Input name="targetValue" type="number" step="any" defaultValue={goal?.targetValue ?? 100} /></div>
              <div className="space-y-2"><Label>Valor atual</Label><Input name="currentValue" type="number" step="any" defaultValue={goal?.currentValue ?? goal?.startValue ?? 0} /></div>
              <div className="space-y-2"><Label>Unidade</Label><Input name="unit" defaultValue={goal?.unit ?? ""} placeholder="R$, livros, horas, clientes, km…" maxLength={30} /></div>
              <p className="text-[11px] text-muted-foreground sm:col-span-2">O progresso é calculado automaticamente: (atual − inicial) ÷ (desejado − inicial) × 100, sem ultrapassar 100%. Unidade livre — não é restrito a valores monetários.</p>
            </div>
          ) : type === "progress" ? (
            <p className="rounded-xl border border-border/60 bg-muted/20 p-3 text-[11px] text-muted-foreground">A meta começa em 0%. Você poderá atualizar o progresso manualmente de 0% a 100% e marcar como concluída ao chegar em 100%.</p>
          ) : (
            <p className="rounded-xl border border-border/60 bg-muted/20 p-3 text-[11px] text-muted-foreground">Meta simples de conclusão. Começa em 0%; marque como concluída para chegar a 100%, ou reabra a qualquer momento. Sem campos de valor.</p>
          )}

          {/* status apenas na edição (não é campo de criação); horizonte removido */}
          {goal ? (
            <div className="space-y-2"><Label>Status</Label><Select value={status} onValueChange={(v) => v && setStatus(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="active">Ativa</SelectItem><SelectItem value="paused">Pausada</SelectItem><SelectItem value="done">Concluída</SelectItem><SelectItem value="archived">Arquivada</SelectItem></SelectContent></Select></div>
          ) : null}

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-between gap-2">
            {goal ? <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => { if (confirm("Excluir esta meta?")) startTransition(async () => { await deleteGoalAction(goal.id); setOpen(false); }); }}>Excluir</Button> : <span />}
            <div className="flex gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar"}</Button></div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

