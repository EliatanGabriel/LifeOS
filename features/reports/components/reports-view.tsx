"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMoney } from "@/features/settings/preferences-provider";
import { formatDateBR } from "@/lib/utils";
import type { Period, PeriodPreset } from "../period";
import type { ProductivityStats, PersonalStats, FinanceStats, Comparison } from "../queries";

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#f43f5e", "#0ea5e9", "#8b5cf6", "#14b8a6", "#f97316"];

export function ReportsView({ period, productivity, personal, finance, comparison, areas }: {
  period: Period; productivity: ProductivityStats; personal: PersonalStats; finance: FinanceStats;
  comparison: { prev: Period; tasks: Comparison; income: Comparison; expense: Comparison; habits: Comparison };
  areas: Array<{ name: string; color: string; tasksCompleted: number; habitsDone: number }>;
}) {
  const money = useMoney();
  const router = useRouter();
  const params = useSearchParams();
  const preset = (params.get("period") ?? period.preset) as PeriodPreset;

  function setPreset(p: PeriodPreset) { const sp = new URLSearchParams(params); sp.set("period", p); if (p !== "custom") { sp.delete("start"); sp.delete("end"); } router.push(`?${sp}`); }
  function setCustom(which: "start" | "end", v: string) { const sp = new URLSearchParams(params); sp.set("period", "custom"); sp.set(which, v); router.push(`?${sp}`); }

  return (
    <div className="space-y-6">
      {/* filtros de período */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
        {(["week", "month", "quarter", "year", "custom"] as PeriodPreset[]).map((p) => <button key={p} onClick={() => setPreset(p)} className={`rounded-lg px-3 py-1.5 text-sm ${preset === p ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>{p === "week" ? "Semana" : p === "month" ? "Mês" : p === "quarter" ? "Trimestre" : p === "year" ? "Ano" : "Personalizado"}</button>)}
        {preset === "custom" ? <>
          <input type="date" value={params.get("start") ?? period.start} onChange={(e) => setCustom("start", e.target.value)} className="rounded-lg border bg-background px-2 py-1.5 text-sm" />
          <span className="text-muted-foreground">→</span>
          <input type="date" value={params.get("end") ?? period.end} onChange={(e) => setCustom("end", e.target.value)} className="rounded-lg border bg-background px-2 py-1.5 text-sm" />
        </> : null}
        <span className="ml-auto text-xs text-muted-foreground">{formatDateBR(period.start)} → {formatDateBR(period.end)}</span>
      </div>

      {/* comparação temporal */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Compare label="Tarefas concluídas" c={comparison.tasks} />
        <Compare label="Receitas" c={comparison.income} money={money} />
        <Compare label="Despesas" c={comparison.expense} money={money} invert />
        <Compare label="Consistência hábitos" c={comparison.habits} suffix="%" />
      </div>

      {/* Produtividade */}
      <Section title="Produtividade" description={`Tarefas no período: ${productivity.completed} concluídas, ${productivity.created} criadas.`}>
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Concluídas" value={productivity.completed} />
          <Stat label="Taxa de conclusão" value={`${productivity.completionRate}%`} />
          <Stat label="Atrasadas" value={productivity.overdue} />
          <Stat label="Projetos concluídos" value={productivity.projectsCompleted} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title="Evolução da produtividade" subtitle="Tarefas concluídas por dia">
            <ResponsiveContainer width="100%" height="100%"><AreaChart data={productivity.series}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" fontSize={9} tickFormatter={(d) => d.slice(8)} /><YAxis fontSize={10} allowDecimals={false} /><Tooltip /><Area type="monotone" dataKey="completed" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} name="Concluídas" /></AreaChart></ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Distribuição por categoria" subtitle="Tarefas concluídas">
            {productivity.byCategory.length === 0 ? <Empty /> : <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={productivity.byCategory} dataKey="count" nameKey="name" outerRadius={70} label={(e: { name?: string }) => e.name}>{productivity.byCategory.map((c, i) => <Cell key={i} fill={c.color ?? COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>}
          </ChartCard>
        </div>
      </Section>

      {/* Desenvolvimento pessoal */}
      <Section title="Desenvolvimento pessoal">
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Metas alcançadas" value={personal.goalsAchieved} />
          <Stat label="Metas ativas" value={personal.goalsActive} />
          <Stat label="Progresso médio metas" value={`${personal.avgGoalProgress}%`} />
          <Stat label="Consistência hábitos" value={`${personal.habitConsistency}%`} />
          <Stat label="Melhor sequência" value={personal.habitBestStreak} />
          <Stat label="Conclusão rotinas" value={`${personal.routineCompletion}%`} />
          <Stat label="Notas criadas" value={personal.notesCreated} />
          <Stat label="Conhecimento criado" value={personal.knowledgeCreated} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title="Histórico da Roda da Vida" subtitle="Pontuação média por avaliação">
            {personal.wheelHistory.length === 0 ? <Empty /> : <ResponsiveContainer width="100%" height="100%"><LineChart data={personal.wheelHistory}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" fontSize={9} tickFormatter={(d) => d.slice(5)} /><YAxis fontSize={10} domain={[0, 10]} /><Tooltip /><Line type="monotone" dataKey="avg" stroke="#6366f1" name="Média" /></LineChart></ResponsiveContainer>}
          </ChartCard>
          <ChartCard title="Áreas que mais evoluíram" subtitle="Roda da Vida (última vs anterior)">
            {personal.wheelEvolution.length === 0 ? <Empty /> : <div className="h-full space-y-1.5 overflow-auto pr-1">{personal.wheelEvolution.slice(0, 8).map((a) => <div key={a.area} className="flex items-center justify-between text-xs"><span className="truncate">{a.area}</span><span className={a.delta > 0 ? "text-emerald-600" : a.delta < 0 ? "text-rose-600" : "text-muted-foreground"}>{a.delta > 0 ? "+" : ""}{a.delta} (→{a.latest})</span></div>)}</div>}
          </ChartCard>
        </div>
        <ChartCard title="Atividade por área" subtitle="Tarefas concluídas + hábitos no período">
          {areas.length === 0 ? <Empty /> : <ResponsiveContainer width="100%" height={200}><BarChart data={areas.slice(0, 10)}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={10} /><YAxis fontSize={10} allowDecimals={false} /><Tooltip /><Bar dataKey="tasksCompleted" fill="#6366f1" name="Tarefas" /><Bar dataKey="habitsDone" fill="#10b981" name="Hábitos" /></BarChart></ResponsiveContainer>}
        </ChartCard>
      </Section>

      {/* Finanças */}
      <Section title="Finanças">
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Receitas" value={money(finance.income)} />
          <Stat label="Despesas" value={money(finance.expense)} />
          <Stat label="Saldo" value={money(finance.balance)} />
          <Stat label="Patrimônio líquido" value={money(finance.netWorth)} />
          <Stat label="Investido" value={money(finance.investedTotal)} />
          <Stat label="Valor atual investimentos" value={money(finance.investedCurrent)} />
          <Stat label="Orçamento planejado" value={money(finance.budgetPlanned)} />
          <Stat label="Orçamento usado" value={money(finance.budgetSpent)} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title="Evolução patrimonial" subtitle="12 meses">
            <ResponsiveContainer width="100%" height="100%"><LineChart data={finance.netWorthSeries}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" fontSize={9} tickFormatter={(d) => d.slice(5)} /><YAxis fontSize={9} width={50} tickFormatter={(v) => money(v).replace("R$", "").trim().slice(0, 8)} /><Tooltip formatter={(v) => money(Number(v ?? 0))} /><Line type="monotone" dataKey="value" stroke="#10b981" name="Patrimônio" /></LineChart></ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Comparação mensal" subtitle="Receitas vs despesas (12 meses)">
            <ResponsiveContainer width="100%" height="100%"><BarChart data={finance.monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" fontSize={9} tickFormatter={(d) => d.slice(5)} /><YAxis fontSize={9} width={50} /><Tooltip formatter={(v) => money(Number(v ?? 0))} /><Legend /><Bar dataKey="income" fill="#10b981" name="Receitas" /><Bar dataKey="expense" fill="#f43f5e" name="Despesas" /></BarChart></ResponsiveContainer>
          </ChartCard>
        </div>
        <ChartCard title="Despesas por categoria" subtitle="No período">
          {finance.byCategory.length === 0 ? <Empty /> : <ResponsiveContainer width="100%" height={200}><BarChart data={finance.byCategory.slice(0, 10)} layout="vertical"><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" fontSize={10} /><YAxis type="category" dataKey="name" fontSize={10} width={110} /><Tooltip formatter={(v) => money(Number(v ?? 0))} /><Bar dataKey="amount" fill="#f43f5e" name="Valor">{finance.byCategory.map((c, i) => <Cell key={i} fill={c.color} />)}</Bar></BarChart></ResponsiveContainer>}
        </ChartCard>
      </Section>
    </div>
  );
}

/* ---------- subcomponentes ---------- */
function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <Card><CardHeader><CardTitle className="text-base">{title}</CardTitle>{description ? <CardDescription>{description}</CardDescription> : null}</CardHeader><CardContent className="space-y-4">{children}</CardContent></Card>;
}
function Stat({ label, value }: { label: string; value: React.ReactNode }) { return <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-xl font-semibold">{value}</p></div>; }
function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) { return <div className="rounded-lg border p-3"><p className="text-sm font-medium">{title}</p>{subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}<div className="mt-2 h-44">{children}</div></div>; }
function Empty() { return <div className="flex h-full items-center justify-center text-xs text-muted-foreground">Sem dados suficientes.</div>; }
function Compare({ label, c, money, suffix, invert }: { label: string; c: Comparison; money?: (n: number) => string; suffix?: string; invert?: boolean }) {
  const fmt = (n: number) => money ? money(n) : `${n}${suffix ?? ""}`;
  const positive = c.deltaPct !== null && (invert ? c.deltaPct <= 0 : c.deltaPct >= 0);
  return <Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-semibold">{fmt(c.current)}</p><p className="text-[11px] text-muted-foreground">anterior {fmt(c.previous)} {c.deltaPct === null ? "· sem base" : <span className={positive ? "text-emerald-600" : "text-rose-600"}>· {c.deltaPct > 0 ? "+" : ""}{c.deltaPct}%</span>}</p></CardContent></Card>;
}
