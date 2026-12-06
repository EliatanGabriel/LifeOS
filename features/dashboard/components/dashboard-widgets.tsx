"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, CheckSquare, Clock, FolderKanban, TrendingUp, Repeat, CalendarDays, Wallet, PiggyBank,
  NotebookPen, Inbox, Bell, Sparkles, BookOpen, Award,
  Settings2, Plus, ChevronUp, ChevronDown, EyeOff, Eye, Trash2, RotateCcw, Save, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from "recharts";
import { TaskListCompact } from "@/features/tasks/components/task-list";
import { KnowledgeWidgets } from "@/features/dashboard/components/knowledge-widgets";
import { useMoney } from "@/features/settings/preferences-provider";
import { formatDateBR } from "@/lib/utils";
import { goalPriorityRank, goalRemaining, isGoalOverdue, isGoalDueSoon, daysUntilDue } from "@/features/goals/utils";
import { WIDGET_REGISTRY, SIZE_LABEL, DEFAULT_LAYOUT, KPI_REGISTRY, KPI_ORDER, DEFAULT_KPIS, type WidgetInstance, type WidgetSize, type KpiId } from "../widgets-registry";
import { saveDashboardLayoutAction, resetDashboardLayoutAction } from "../actions";
import type { DashboardData } from "../queries";

/* ---------------- helpers ---------------- */
function spanClass(size: WidgetSize): string {
  switch (size) {
    case "sm": return "sm:col-span-1";
    case "md": return "sm:col-span-1 lg:col-span-1";
    case "lg": return "sm:col-span-2 lg:col-span-2";
    case "full": return "sm:col-span-2 lg:col-span-3";
    default: return "";
  }
}
function MiniBar({ pct }: { pct: number }) {
  const value = Math.max(0, Math.min(100, pct));
  return <div className="h-1.5 rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${value}%` }} /></div>;
}
function KpiCard({ label, value, sub, icon, color }: { label: string; value: React.ReactNode; sub?: string; icon: React.ReactNode; color?: string }) {
  return (
    <Card className="card-interactive h-full">
      <CardContent className="flex h-full flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-4"><p className="text-sm font-medium text-muted-foreground">{label}</p><div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${color ?? "bg-primary/10 text-primary"}`}>{icon}</div></div>
        <p className="text-3xl font-semibold leading-none tracking-tight tabular-nums">{value}</p>
        {sub ? <p className="text-xs text-muted-foreground">{sub}</p> : <span className="h-4" />}
      </CardContent>
    </Card>
  );
}

/* estado vazio elegante dentro do widget */
function WidgetEmpty({ icon, title, hint, href, cta }: { icon: React.ReactNode; title: string; hint?: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center">
      <span className="mb-2 flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">{icon}</span>
      <p className="text-sm font-medium">{title}</p>
      {hint ? <p className="mt-1 max-w-xs text-xs text-muted-foreground">{hint}</p> : null}
      {href && cta ? <Link href={href} className="mt-3 inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs hover:bg-muted">{cta}<ArrowRight className="size-3" /></Link> : null}
    </div>
  );
}

/* célula de estatística compacta (sem card aninhado) */
function Stat({ label, value, sub, accent }: { label: string; value: React.ReactNode; sub?: string; accent?: string }) {
  return (
    <div className="bg-card p-4 sm:p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-2 text-2xl font-semibold leading-none tracking-tight tabular-nums ${accent ?? ""}`}>{value}</p>
      {sub ? <p className="mt-1.5 text-[11px] text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

/* ================================================================== */

export function DashboardWidgets({ data, initialLayout }: { data: DashboardData; initialLayout: WidgetInstance[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [layout, setLayout] = React.useState<WidgetInstance[]>(initialLayout.length ? initialLayout : DEFAULT_LAYOUT);
  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const active = layout.filter((w) => !w.hidden);
  const hidden = layout.filter((w) => w.hidden);
  const available = Object.keys(WIDGET_REGISTRY).filter((id) => !layout.some((w) => w.id === id));

  function move(id: string, dir: -1 | 1) {
    setLayout((cur) => { const i = cur.findIndex((w) => w.id === id); if (i < 0) return cur; const j = i + dir; if (j < 0 || j >= cur.length) return cur; const next = [...cur]; [next[i], next[j]] = [next[j], next[i]]; return next; });
  }
  function setSize(id: string, size: WidgetSize) { setLayout((cur) => cur.map((w) => (w.id === id ? { ...w, size } : w))); }
  function toggleKpi(id: string, kpi: KpiId) {
    setLayout((cur) => cur.map((w) => {
      if (w.id !== id) return w;
      const curKpis = w.kpis ?? DEFAULT_KPIS;
      const next = curKpis.includes(kpi) ? curKpis.filter((k) => k !== kpi) : [...curKpis, kpi];
      return { ...w, kpis: next.length ? next : curKpis };
    }));
  }
  function toggleHidden(id: string) { setLayout((cur) => cur.map((w) => (w.id === id ? { ...w, hidden: !w.hidden } : w))); }
  function remove(id: string) { setLayout((cur) => cur.filter((w) => w.id !== id)); }
  function add(id: string) { setLayout((cur) => [...cur, { id, size: WIDGET_REGISTRY[id].defaultSize }]); }

  async function save() {
    setSaving(true);
    const res = await saveDashboardLayoutAction(layout);
    setSaving(false);
    if (res.ok) { toast({ type: "success", title: "Dashboard salvo" }); router.refresh(); }
    else toast({ type: "error", title: "Erro ao salvar", description: res.error });
  }
  async function reset() {
    const res = await resetDashboardLayoutAction();
    if (res.ok) { setLayout(DEFAULT_LAYOUT); toast({ type: "success", title: "Layout restaurado" }); router.refresh(); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2">
        {editing ? (
          <>
            <Button variant="ghost" size="sm" onClick={reset}><RotateCcw className="size-4" />Restaurar padrão</Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancelar</Button>
            <Button size="sm" onClick={save} disabled={saving}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}Salvar</Button>
          </>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Settings2 className="size-4" />Personalizar</Button>
        )}
      </div>

      {editing && available.length > 0 ? (
        <Card><CardContent className="flex flex-wrap items-center gap-2 p-3">
          <span className="text-xs text-muted-foreground">Adicionar widget:</span>
          {available.map((id) => <Button key={id} variant="outline" size="sm" onClick={() => add(id)}><Plus className="size-3.5" />{WIDGET_REGISTRY[id].title}</Button>)}
        </CardContent></Card>
      ) : null}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(editing ? layout : active).map((w) => {
          const def = WIDGET_REGISTRY[w.id]; if (!def) return null;
          const size = w.size ?? def.defaultSize;
          const Icon = def.icon;
          return (
            <div key={w.id} className={`min-w-0 ${spanClass(size)} ${w.hidden ? "opacity-50" : ""}`}>
              {w.id === "knowledge" && !editing ? <KnowledgeWidgets data={data.knowledge} /> : (
              <Card className="h-full">
                {editing ? (
                  <div className="flex items-center justify-between gap-1 border-b bg-muted/30 px-3 py-1.5">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium"><Icon className="size-3.5 shrink-0" /><span className="truncate">{def.title}</span></span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      {(["sm", "md", "lg", "full"] as WidgetSize[]).map((s) => <button key={s} onClick={() => setSize(w.id, s)} className={`rounded px-1.5 py-0.5 text-[10px] ${size === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`} title={`Tamanho ${SIZE_LABEL[s]}`}>{SIZE_LABEL[s]}</button>)}
                      <button onClick={() => move(w.id, -1)} aria-label="Mover para cima" className="rounded p-1 hover:bg-muted"><ChevronUp className="size-3.5" /></button>
                      <button onClick={() => move(w.id, 1)} aria-label="Mover para baixo" className="rounded p-1 hover:bg-muted"><ChevronDown className="size-3.5" /></button>
                      <button onClick={() => toggleHidden(w.id)} aria-label={w.hidden ? "Mostrar" : "Ocultar"} className="rounded p-1 hover:bg-muted">{w.hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}</button>
                      <button onClick={() => remove(w.id)} aria-label="Remover" className="rounded p-1 text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" /></button>
                    </div>
                  </div>
                ) : null}
                {editing && w.id === "overview" ? (
                  <div className="flex flex-wrap items-center gap-1 border-b bg-muted/20 px-3 py-1.5">
                    <span className="text-[10px] font-medium text-muted-foreground">Indicadores:</span>
                    {KPI_ORDER.map((k) => { const on = (w.kpis ?? DEFAULT_KPIS).includes(k); return <button key={k} onClick={() => toggleKpi(w.id, k)} className={`rounded px-1.5 py-0.5 text-[10px] ${on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`} title={on ? "Ocultar" : "Mostrar"}>{KPI_REGISTRY[k].title}</button>; })}
                  </div>
                ) : null}
                {w.id !== "knowledge" || editing ? <WidgetBody id={w.id} data={data} kpis={w.kpis} /> : null}
              </Card>
              )}
            </div>
          );
        })}
      </div>

      {editing && hidden.length > 0 ? (
        <Card><CardContent className="flex flex-wrap items-center gap-2 p-3"><span className="text-xs text-muted-foreground">Ocultos:</span>{hidden.map((w) => <Button key={w.id} variant="outline" size="sm" onClick={() => toggleHidden(w.id)}><Eye className="size-3.5" />{WIDGET_REGISTRY[w.id]?.title}</Button>)}</CardContent></Card>
      ) : null}

      {layout.length === 0 ? <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Nenhum widget. Clique em Personalizar para adicionar.</p> : null}
    </div>
  );
}

/* ---------------- renderização de cada widget ---------------- */

function WidgetBody({ id, data, kpis }: { id: string; data: DashboardData; kpis?: string[] }) {
  const money = useMoney();
  const activeProjects = data.projects.filter((p) => p.status === "active").length;
  const activeGoals = data.goals.filter((g) => g.goal.status === "active");
  const goalsAvg = activeGoals.length ? Math.round(activeGoals.reduce((a, g) => a + g.goal.progressPercent, 0) / activeGoals.length) : 0;
  const completion = data.summary.total === 0 ? 0 : Math.round((data.summary.done / data.summary.total) * 100);

  switch (id) {
    case "overview": {
      const kpiSet = new Set<string>(kpis ?? DEFAULT_KPIS);
      const cells: Array<React.ReactNode> = [];
      if (kpiSet.has("tasks-done")) cells.push(<Stat key="tasks-done" label="Tarefas concluídas" value={data.summary.done} sub={`${data.completedThisMonth} no mês · ${completion}%`} accent="text-emerald-600 dark:text-emerald-400" />);
      if (kpiSet.has("tasks-pending")) cells.push(<Stat key="tasks-pending" label="Tarefas pendentes" value={data.summary.pending} sub={data.summary.overdue > 0 ? `${data.summary.overdue} atrasada(s)` : "nenhuma atrasada"} accent={data.summary.overdue > 0 ? "text-amber-600" : ""} />);
      if (kpiSet.has("projects-goals")) cells.push(<Stat key="projects-goals" label="Projetos e metas ativos" value={`${activeProjects} / ${activeGoals.length}`} sub={`progresso médio ${goalsAvg}%`} accent="text-violet-600 dark:text-violet-400" />);
      if (kpiSet.has("net-worth")) cells.push(<Stat key="net-worth" label="Patrimônio líquido" value={money(data.finance.netWorth)} sub={`saldo ${money(data.finance.totalBalance)}`} accent={data.finance.netWorth < 0 ? "text-rose-600" : ""} />);
      if (kpiSet.has("habits")) cells.push(<Stat key="habits" label="Hábitos realizados" value={`${data.habits.doneTodayCount}/${data.habits.todayTotal}`} sub={`${data.habits.rate}% consistência`} />);
      return (
        <>
          <CardHeader className="pb-3"><CardTitle className="text-base">Visão geral</CardTitle><CardDescription>Indicadores essenciais da sua situação.</CardDescription></CardHeader>
          <CardContent className="px-0 pb-0">
            {cells.length === 0 ? <div className="p-5"><WidgetEmpty icon={<CheckSquare className="size-5" />} title="Nenhum indicador" hint="Escolha indicadores em Personalizar." /></div> : <div className={`grid grid-cols-2 gap-px overflow-hidden border-t bg-border sm:grid-cols-3 ${xlCols(cells.length)}`}>{cells}</div>}
          </CardContent>
        </>
      );
    }
    case "tasks-completed": return <KpiCard label="Tarefas concluídas" value={data.summary.done} sub={`${completion}% de conclusão geral`} icon={<CheckSquare className="size-4 text-emerald-600 dark:text-emerald-400" />} color="rounded-lg bg-emerald-500/10 p-2" />;
    case "tasks-pending": return <KpiCard label="Tarefas pendentes" value={data.summary.pending} sub={data.summary.overdue > 0 ? `${data.summary.overdue} atrasada(s)` : "Nenhuma atrasada"} icon={<Clock className="size-4 text-amber-600 dark:text-amber-400" />} color="rounded-lg bg-amber-500/10 p-2" />;
    case "today-tasks":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Meu Dia</CardTitle><CardDescription>Tarefas prioritárias, compromissos, hábitos e progresso diário.</CardDescription></div><Link href="/my-day" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">Meu Dia <ArrowRight className="size-3.5" /></Link></CardHeader>
          <CardContent>{data.todayTasks.length === 0 ? <WidgetEmpty icon={<CheckSquare className="size-5" />} title="Nada marcado para hoje" hint="Planeje seu dia." href="/tasks" cta="Ver tarefas" /> : <TaskListCompact tasks={data.todayTasks} />}</CardContent>
        </>
      );
    case "projects-active": return <KpiCard label="Projetos em andamento" value={activeProjects} icon={<FolderKanban className="size-4 text-violet-600" />} color="rounded-lg bg-violet-500/10 p-2" />;
    case "goals-active": return <KpiCard label="Metas em andamento" value={activeGoals.length} sub={`Progresso médio ${goalsAvg}%`} icon={<TrendingUp className="size-4" />} />;
    case "goals-progress":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Metas prioritárias</CardTitle><CardDescription>Progresso médio: {goalsAvg}%</CardDescription></div><Link href="/goals" className="text-sm text-muted-foreground hover:text-foreground">Ver</Link></CardHeader>
          <CardContent className="space-y-3">{activeGoals.length === 0 ? <WidgetEmpty icon={<TrendingUp className="size-5" />} title="Nenhuma meta ativa" hint="Crie uma meta para acompanhar seu progresso." href="/goals" cta="Criar meta" /> : [...activeGoals].sort((a, b) => goalPriorityRank(a.goal.priority) - goalPriorityRank(b.goal.priority) || a.goal.progressPercent - b.goal.progressPercent).slice(0, 5).map(({ goal: g }) => (<div key={g.id} className="space-y-1"><div className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{g.title}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{g.progressPercent}%</span></div><MiniBar pct={g.progressPercent} />{isGoalOverdue(g) ? <p className="text-[11px] text-rose-600">Atrasada</p> : isGoalDueSoon(g, 7) ? <p className="text-[11px] text-amber-600">Prazo em {daysUntilDue(g)}d</p> : <p className="text-[11px] text-muted-foreground">{goalRemaining(g).label}</p>}</div>))}</CardContent>
        </>
      );
    case "habits-today":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Hábitos de hoje</CardTitle><CardDescription>Consistência diária.</CardDescription></div><Link href="/habits" className="text-sm text-muted-foreground hover:text-foreground">Ver</Link></CardHeader>
          <CardContent className="space-y-2">{data.habits.todayItems.length === 0 ? <WidgetEmpty icon={<Repeat className="size-5" />} title="Nenhum hábito para hoje" hint="Crie um hábito para manter consistência." href="/habits" cta="Criar hábito" /> : data.habits.todayItems.slice(0, 6).map((i) => (<div key={i.habit.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"><span className="truncate">{i.habit.name}</span><span className={i.doneToday ? "text-emerald-600 dark:text-emerald-400 text-xs" : "text-muted-foreground text-xs"}>{i.doneToday ? "Feito" : "Pendente"}</span></div>))}</CardContent>
        </>
      );
    case "habits-consistency": return <KpiCard label="Consistência dos hábitos" value={`${data.habits.rate}%`} sub={`${data.habits.doneTodayCount}/${data.habits.todayTotal} hoje`} icon={<Repeat className="size-4 text-sky-600" />} color="rounded-lg bg-sky-500/10 p-2" />;
    case "routines":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Rotinas</CardTitle><CardDescription>Suas rotinas pessoais.</CardDescription></div><Link href="/routines" className="text-sm text-muted-foreground hover:text-foreground">Ver</Link></CardHeader>
          <CardContent className="space-y-2">{data.routines.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma rotina criada.</p> : data.routines.slice(0, 5).map((r) => (<div key={r.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"><span>{r.name}</span><span className="text-xs text-muted-foreground">{r.isActive ? "Ativa" : "Inativa"}</span></div>))}</CardContent>
        </>
      );
    case "upcoming-events":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Compromissos próximos</CardTitle><CardDescription>Próximos 7 dias.</CardDescription></div><Link href="/calendar" className="text-sm text-muted-foreground hover:text-foreground">Calendário</Link></CardHeader>
          <CardContent className="space-y-2">{data.upcomingEvents.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum compromisso.</p> : data.upcomingEvents.map((e) => (<div key={e.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"><span className="truncate">{e.title}</span><span className="shrink-0 text-xs text-muted-foreground">{formatDateBR(e.date)}{e.startTime ? ` · ${e.startTime}` : ""}</span></div>))}</CardContent>
        </>
      );
    case "finance-summary": return <KpiCard label="Receitas e despesas" value={money(data.finance.income - data.finance.expense)} sub={`${money(data.finance.income)} / ${money(data.finance.expense)}`} icon={<Wallet className="size-4" />} />;
    case "net-worth": return <KpiCard label="Patrimônio líquido" value={money(data.finance.netWorth)} icon={<PiggyBank className="size-4 text-emerald-600" />} color="rounded-lg bg-emerald-500/10 p-2" />;
    case "finance-evolution":
      return (
        <>
          <CardHeader><CardTitle className="text-base">Evolução financeira</CardTitle><CardDescription>Fluxo de caixa (12 meses): receitas {money(data.finance.income)} · despesas {money(data.finance.expense)} no mês. Patrimônio líquido separado.</CardDescription></CardHeader>
          <CardContent className="h-56">
            {data.financeMonthly.every((m) => m.income === 0 && m.expense === 0) ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed text-center"><Wallet className="mb-2 size-5 text-muted-foreground" /><p className="text-sm font-medium">Sem movimentações no período</p><Link href="/finance/transactions" className="mt-2 text-xs text-primary hover:underline">Registrar</Link></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.financeMonthly.map((m) => ({ month: m.month.slice(5), income: m.income / 100, expense: m.expense / 100 }))} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                  <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tickMargin={6} />
                  <YAxis fontSize={10} width={44} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(Number(v))}`} />
                  <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} />
                  <Bar dataKey="income" fill="#10b981" name="Receitas" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="expense" fill="#f43f5e" name="Despesas" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </>
      );
    case "investments": return <KpiCard label="Investimentos" value={money(data.finance.investedCurrent)} sub={`Investido ${money(data.finance.invested)}`} icon={<TrendingUp className="size-4" />} />;
    case "recent-activity":
      return (
        <>
          <CardHeader><CardTitle className="text-base">Atividades recentes</CardTitle></CardHeader>
          <CardContent className="space-y-2">{data.recentActivity.length === 0 ? <WidgetEmpty icon={<NotebookPen className="size-5" />} title="Nenhuma atividade" hint="Suas ações aparecerão aqui." href="/dashboard" cta="Começar" /> : data.recentActivity.slice(0, 8).map((a) => (<div key={a.id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{a.title}</span><span className="shrink-0 text-[11px] text-muted-foreground">{a.createdAt.slice(11, 16)}</span></div>))}</CardContent>
        </>
      );
    case "areas":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Áreas da vida</CardTitle><CardDescription>Pilares pessoais.</CardDescription></div><Link href="/areas" className="text-sm text-muted-foreground hover:text-foreground">Ver</Link></CardHeader>
          <CardContent><div className="grid grid-cols-2 gap-2">{data.areas.slice(0, 6).map((a) => (<Link key={a.id} href={`/areas/${a.id}`} className="rounded-lg border bg-muted/30 px-3 py-3 text-sm hover:bg-muted/60 transition-colors"><span className="inline-flex items-center gap-2"><span className="size-2 rounded-full" style={{ backgroundColor: a.color }} />{a.name}</span></Link>))}</div></CardContent>
        </>
      );
    case "wheel":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Roda da Vida</CardTitle><CardDescription>Última avaliação.</CardDescription></div><Link href="/wheel" className="text-sm text-muted-foreground hover:text-foreground">Abrir</Link></CardHeader>
          <CardContent>{!data.latestWheel ? <p className="text-sm text-muted-foreground">Nenhuma avaliação ainda.</p> : (<div className="space-y-2"><p className="text-sm font-medium">Data: {formatDateBR(data.latestWheel.assessment.date)}</p><div className="space-y-1.5">{data.latestWheel.scores.slice(0, 5).map((s) => (<div key={s.id} className="flex items-center justify-between text-xs"><span className="text-muted-foreground truncate">{s.areaName}</span><span className="font-medium">{s.score}/10</span></div>))}</div></div>)}</CardContent>
        </>
      );
    case "knowledge": return <KnowledgeWidgets data={data.knowledge} />;
    case "notes":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Notas</CardTitle><CardDescription>Atualizadas recentemente.</CardDescription></div><Link href="/notes" className="text-sm text-muted-foreground hover:text-foreground">Ver</Link></CardHeader>
          <CardContent className="space-y-2">{data.notesRecent.length === 0 ? <WidgetEmpty icon={<NotebookPen className="size-5" />} title="Nenhuma nota" hint="Registre uma nota ou ideia." href="/notes" cta="Nova nota" /> : data.notesRecent.map((n) => (<Link key={n.id} href={`/notes/${n.id}`} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40"><span className="truncate">{n.title}</span><NotebookPen className="size-3.5 shrink-0 text-muted-foreground" /></Link>))}</CardContent>
        </>
      );
    case "journal":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Diário</CardTitle></div><Link href="/journal" className="text-sm text-muted-foreground hover:text-foreground">Ver</Link></CardHeader>
          <CardContent className="space-y-2">{data.journalRecent.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma entrada.</p> : data.journalRecent.slice(0, 4).map((j) => (<div key={j.id} className="rounded-lg border px-3 py-2 text-sm"><p className="truncate">{j.title ?? "Sem título"}</p><p className="text-[11px] text-muted-foreground">{formatDateBR(j.date)}</p></div>))}</CardContent>
        </>
      );
    case "inbox": return <KpiCard label="Inbox" value={data.inboxCount} sub="Itens pendentes" icon={<Inbox className="size-4" />} />;
    case "notifications": return <KpiCard label="Notificações" value={data.unreadNotifications} sub="Não lidas" icon={<Bell className="size-4" />} />;
    case "insights":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Insights</CardTitle><CardDescription>Baseados nos seus dados.</CardDescription></div></CardHeader>
          <CardContent className="space-y-2">{data.insights.length === 0 ? <p className="text-sm text-muted-foreground">Sem insights no momento. Continue registrando seus dados.</p> : data.insights.slice(0, 3).map((i) => (<div key={i.id} className="rounded-lg border px-3 py-2 text-sm"><div className="flex items-center gap-1.5"><Sparkles className="size-3.5 shrink-0 text-primary" /><span className="font-medium truncate">{i.title}</span></div><p className="mt-1 text-xs text-muted-foreground line-clamp-2">{i.description}</p></div>))}</CardContent>
        </>
      );
    case "weekly-review":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Revisão semanal</CardTitle><CardDescription>Reflita sobre a semana.</CardDescription></div><BookOpen className="size-4 text-muted-foreground" /></CardHeader>
          <CardContent><Link href="/reviews" className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40">Fazer revisão semanal <ArrowRight className="size-3.5" /></Link></CardContent>
        </>
      );
    case "achievements":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Conquistas</CardTitle></div><Award className="size-4 text-amber-600" /></CardHeader>
          <CardContent className="space-y-2">{data.achievements.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma conquista ainda.</p> : data.achievements.slice(0, 5).map((a) => (<div key={a.id} className="flex items-center gap-2 text-sm"><Award className="size-3.5 shrink-0 text-amber-600" /><span className="truncate">{a.title}</span></div>))}</CardContent>
        </>
      );
    case "quick-links":
      return (
        <>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Ações rápidas</CardTitle><CardDescription>Atalhos para começar.</CardDescription></div><CalendarDays className="size-4 text-muted-foreground" /></CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            <QuickAction href="/planning" icon={<CalendarDays className="size-4" />} title="Planejamento" desc="Semana e mês" />
            <QuickAction href="/goals" icon={<TrendingUp className="size-4" />} title="Metas" desc="Criar/atualizar" />
            <QuickAction href="/habits" icon={<Repeat className="size-4" />} title="Hábitos" desc="Registrar" />
            <QuickAction href="/wheel" icon={<NotebookPen className="size-4" />} title="Roda da Vida" desc="Avaliar" />
          </CardContent>
        </>
      );
    default:
      return <CardContent className="p-5 text-sm text-muted-foreground">Widget indisponível.</CardContent>;
  }
}

function QuickAction({ href, icon, title, desc }: { href: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link href={href} className="card-interactive flex items-center gap-3 rounded-lg border px-3 py-2.5 hover:bg-muted/40">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
      <span className="min-w-0"><span className="block truncate text-sm font-medium">{title}</span><span className="block truncate text-xs text-muted-foreground">{desc}</span></span>
    </Link>
  );
}

function xlCols(n: number): string { return n <= 1 ? "xl:grid-cols-1" : n === 2 ? "xl:grid-cols-2" : n === 3 ? "xl:grid-cols-3" : n === 4 ? "xl:grid-cols-4" : "xl:grid-cols-5"; }
