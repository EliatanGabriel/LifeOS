"use client";

import Link from "next/link";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { CheckSquare, Clock, AlertTriangle, FolderKanban, Target, TrendingUp, Wallet, Repeat, CalendarDays, ListChecks, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrencyBRL, formatDateBR } from "@/lib/utils";
import type { WeeklyReviewData } from "../queries";

const TOOLTIP = { borderRadius: 8, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 } as const;
const COLORS = ["#0f766e", "#0ea5e9", "#8b5cf6", "#f59e0b", "#f43f5e", "#10b981", "#64748b"];

function Stat({ icon, label, value, sub, accent }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string; accent?: string }) {
  return <Card><CardContent className="flex items-center gap-3 p-4"><span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${accent ?? "bg-primary/10 text-primary"}`}>{icon}</span><div className="min-w-0"><p className="text-2xl font-semibold leading-none tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p>{sub ? <p className="text-[11px] text-muted-foreground">{sub}</p> : null}</div></CardContent></Card>;
}

export function WeeklyReviewDashboard({ data }: { data: WeeklyReviewData }) {
  const s = data.summary; const f = data.finance; const h = data.habits; const a = data.analysis; const n = data.nextWeek;
  const habitBar = h.items.map((x) => ({ name: x.name.slice(0, 10), consistency: x.consistency, done: x.doneCount, scheduled: x.scheduledCount }));
  const finData = f.topCategories.map((c) => ({ name: c.name, value: c.total }));
  const daily = data.dailyCompleted.map((d) => ({ day: formatDateBR(d.date).slice(0, 5), completed: d.completed }));

  return (
    <div className="space-y-6">
      {/* RESUMO DA SEMANA */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat icon={<CheckSquare className="size-4" />} label="Tarefas concluídas" value={s.tasksCompleted} accent="bg-emerald-500/10 text-emerald-600" />
        <Stat icon={<Clock className="size-4" />} label="Tarefas pendentes" value={s.tasksPending} sub={`${s.tasksPendingWeek} na semana`} accent="bg-amber-500/10 text-amber-600" />
        <Stat icon={<AlertTriangle className="size-4" />} label="Tarefas atrasadas" value={s.tasksOverdue} sub={`${s.tasksOverdueWeek} na semana`} accent="bg-rose-500/10 text-rose-600" />
        <Stat icon={<FolderKanban className="size-4" />} label="Projetos em andamento" value={s.projectsActive} accent="bg-violet-500/10 text-violet-600" />
        <Stat icon={<Target className="size-4" />} label="Metas com progresso" value={s.goalsWithProgress} accent="bg-sky-500/10 text-sky-600" />
      </div>

      {/* FLUXO DA SEMANA + FINANÇAS */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Tarefas concluídas por dia</CardTitle><CardDescription>Ritmo da semana.</CardDescription></CardHeader>
          <CardContent className="h-52"><ResponsiveContainer width="100%" height="100%"><BarChart data={daily} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" /><XAxis dataKey="day" fontSize={10} tickLine={false} axisLine={false} /><YAxis fontSize={10} width={28} tickLine={false} axisLine={false} allowDecimals={false} /><Tooltip contentStyle={TOOLTIP} /><Bar dataKey="completed" name="Concluídas" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0"><div className="inline-flex items-center gap-2"><Wallet className="size-4" /><CardTitle className="text-base">Finanças da semana</CardTitle></div><Link href="/finance" className="text-xs text-muted-foreground hover:text-foreground">Finanças</Link></CardHeader>
          <CardContent className="space-y-2">
            <Row label="Receitas" value={formatCurrencyBRL(f.income)} cls="text-emerald-600" />
            <Row label="Despesas" value={formatCurrencyBRL(f.expense)} cls="text-rose-600" />
            <Row label="Saldo do período" value={formatCurrencyBRL(f.balance)} cls={f.balance >= 0 ? "text-emerald-600" : "text-rose-600"} />
            {f.topCategories.length > 0 ? <div className="pt-1"><p className="text-[11px] font-medium text-muted-foreground">Maiores gastos</p>{f.topCategories.map((c) => <div key={c.name} className="flex justify-between text-xs"><span className="truncate">{c.name}</span><span className="tabular-nums">{formatCurrencyBRL(c.total)}</span></div>)}</div> : <p className="text-xs text-muted-foreground">Sem despesas na semana.</p>}
          </CardContent>
        </Card>
      </div>

      {f.topCategories.length > 0 ? (
        <Card><CardHeader><CardTitle className="text-base">Categorias com maiores gastos</CardTitle></CardHeader><CardContent className="h-52"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={finData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={75} paddingAngle={2}>{finData.map((c, i) => <Cell key={c.name} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip contentStyle={TOOLTIP} formatter={(v: unknown) => formatCurrencyBRL(Number(v ?? 0))} /></PieChart></ResponsiveContainer></CardContent></Card>
      ) : null}

      {/* HÁBITOS */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0"><div className="inline-flex items-center gap-2"><Repeat className="size-4" /><CardTitle className="text-base">Hábitos</CardTitle></div><span className="text-sm font-semibold tabular-nums">{h.consistency}% consistência</span></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Mini label="Realizados" value={h.realized} />
            <Mini label="Dias cumpridos" value={h.days.length} />
            <Mini label="Precisam atenção" value={h.needsAttention.length} />
          </div>
          {h.items.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum hábito ativo.</p> : (
            <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={habitBar} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border" /><XAxis type="number" domain={[0, 100]} fontSize={10} tickLine={false} axisLine={false} /><YAxis type="category" dataKey="name" width={80} fontSize={10} tickLine={false} axisLine={false} /><Tooltip contentStyle={TOOLTIP} /><Bar dataKey="consistency" name="Consistência %" fill="#8b5cf6" radius={[0, 4, 4, 0]} maxBarSize={16} /></BarChart></ResponsiveContainer></div>
          )}
          {h.needsAttention.length > 0 ? <p className="text-[11px] text-amber-600">Precisam atenção: {h.needsAttention.map((x) => x.name).join(", ")}</p> : null}
        </CardContent>
      </Card>

      {/* ANÁLISE */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><TrendingUp className="size-4" />Principais avanços</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {a.advances.length === 0 && a.goalsWithProgress.length === 0 ? <p className="text-sm text-muted-foreground">Sem avanços registrados na semana.</p> : <>
              {a.advances.map((t, i) => <Row key={i} label={`✓ ${t}`} value="" />)}
              {a.goalsWithProgress.map((t, i) => <Row key={`g${i}`} label={`Meta: ${t}`} value="progresso" />)}
            </>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><AlertTriangle className="size-4" />Pendências &amp; reorganizar</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">{a.needsReorganize.length === 0 ? <p className="text-sm text-muted-foreground">Nada pendente. Boa!</p> : a.needsReorganize.map((p, i) => <div key={i} className="flex justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm"><span className="truncate">{p.title}</span><span className="shrink-0 text-[11px] text-muted-foreground">{p.reason}</span></div>)}</CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Target className="size-4" />Metas próximas do prazo</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">{a.goalsNearDeadline.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma meta próxima do prazo.</p> : a.goalsNearDeadline.map((g) => <Link key={g.id} href={`/goals/${g.id}`} className="flex justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm hover:bg-muted/40"><span className="truncate">{g.title}</span><span className={`shrink-0 text-[11px] ${g.overdue ? "text-rose-600" : "text-muted-foreground"}`}>{g.targetDate ? formatDateBR(g.targetDate) : "—"}{g.overdue ? " · atrasada" : ""}</span></Link>)}</CardContent>
        </Card>
      </div>

      {/* PRÓXIMA SEMANA */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0"><div className="inline-flex items-center gap-2"><CalendarDays className="size-4" /><CardTitle className="text-base">Próxima semana</CardTitle></div><span className="text-xs text-muted-foreground">{formatDateBR(data.nextWeekStart)} – {formatDateBR(data.nextWeekEnd)}</span></CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-3">
          <div><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Compromissos</p>{n.events.length === 0 ? <p className="text-xs text-muted-foreground">Nenhum compromisso.</p> : <ul className="space-y-1">{n.events.map((e) => <li key={e.id} className="text-sm"><span className="text-xs text-muted-foreground">{formatDateBR(e.date)}{e.startTime ? ` ${e.startTime}` : ""}</span> {e.title}</li>)}</ul>}</div>
          <div><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Tarefas importantes</p>{n.importantTasks.length === 0 ? <p className="text-xs text-muted-foreground">Nenhuma.</p> : <ul className="space-y-1">{n.importantTasks.map((t) => <li key={t.id} className="text-sm">{t.title}<span className="ml-1 text-[11px] text-muted-foreground">{t.priority}</span></li>)}</ul>}</div>
          <div><p className="mb-1.5 text-xs font-semibold text-muted-foreground">Metas prioritárias</p>{n.priorityGoals.length === 0 ? <p className="text-xs text-muted-foreground">Nenhuma.</p> : <ul className="space-y-1">{n.priorityGoals.map((g) => <li key={g.id} className="text-sm"><Link href={`/goals/${g.id}`} className="hover:underline">{g.title}</Link><span className="ml-1 text-[11px] text-muted-foreground">{g.progressPercent}%</span></li>)}</ul>}</div>
        </CardContent>
      </Card>

      <Link href="/planning" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ListChecks className="size-4" />Planejar próxima semana <ArrowRight className="size-3.5" /></Link>
    </div>
  );
}

function Row({ label, value, cls }: { label: string; value: string; cls?: string }) { return <div className="flex items-center justify-between gap-2 text-sm"><span className="min-w-0 truncate text-muted-foreground">{label}</span><span className={`shrink-0 tabular-nums ${cls ?? ""}`}>{value}</span></div>; }
function Mini({ label, value }: { label: string; value: React.ReactNode }) { return <div className="rounded-lg border px-3 py-2"><p className="text-[11px] text-muted-foreground">{label}</p><p className="mt-0.5 text-lg font-semibold tabular-nums">{value}</p></div>; }
