"use client";

import {
  ResponsiveContainer, ComposedChart, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Line,
  PieChart, Pie, Cell, LineChart, Legend,
} from "recharts";
import { TrendingUp, PiggyBank, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrencyBRL } from "@/lib/utils";
import type { CashFlow, CategorySpend, NetWorthBreakdown, InvestmentsSummary, InvestmentMovePoint } from "../analytics";

const INCOME = "#10b981"; const EXPENSE = "#f43f5e"; const BALANCE = "#0ea5e9"; const INVEST = "#8b5cf6";
const TOOLTIP = { borderRadius: 8, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 } as const;
const PIE_COLORS = ["#0f766e", "#0ea5e9", "#8b5cf6", "#f59e0b", "#f43f5e", "#10b981", "#64748b", "#ec4899", "#14b8a6", "#a855f7"];

function moneyTick(v: number) { const n = Number(v); const abs = Math.abs(n); const s = abs >= 100000 ? `${(n / 100000).toFixed(0)}k` : `${Math.round(n / 100)}`; return s; }

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-[11px] text-muted-foreground">—</span>;
  const up = value >= 0;
  return <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${up ? "text-emerald-600" : "text-rose-600"}`}>{up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(value)}%</span>;
}

export function FinanceDashboard({ cashFlow, categoryComparison, netWorth, netWorthEvolution, investments, investmentMoves, monthLabel }: {
  cashFlow: CashFlow;
  categoryComparison: Array<CategorySpend & { prevTotal: number; delta: number | null }>;
  netWorth: NetWorthBreakdown;
  netWorthEvolution: Array<{ month: string; netWorth: number; cash: number; investedCurrent: number }>;
  investments: InvestmentsSummary;
  investmentMoves: InvestmentMovePoint[];
  monthLabel: string;
}) {
  const flowData = cashFlow.points.map((p) => ({ month: p.month.slice(5), income: p.income, expense: p.expense, balance: p.balanceEnd }));
  const topCats = categoryComparison.slice(0, 8);
  const pieData = topCats.filter((c) => c.total > 0).map((c) => ({ name: c.name, value: c.total, color: c.color }));

  return (
    <div className="space-y-6">
      {/* FLUXO DE CAIXA */}
      <Card>
        <CardHeader className="flex-col items-start gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div><CardTitle className="text-base">Fluxo de caixa</CardTitle><CardDescription>Entradas vs saídas e evolução do saldo ({cashFlow.points.length} meses).</CardDescription></div>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full" style={{ backgroundColor: INCOME }} />Receitas <Delta value={cashFlow.incomeDelta} /></span>
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full" style={{ backgroundColor: EXPENSE }} />Despesas <Delta value={cashFlow.expenseDelta} /></span>
          </div>
        </CardHeader>
        <CardContent className="h-72">
          {cashFlow.points.every((p) => p.income === 0 && p.expense === 0) ? (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">Sem movimentações no período.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={flowData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tickMargin={6} />
                <YAxis yAxisId="v" fontSize={10} width={48} tickLine={false} axisLine={false} tickFormatter={moneyTick} />
                <YAxis yAxisId="b" orientation="right" fontSize={10} width={48} tickLine={false} axisLine={false} tickFormatter={moneyTick} />
                <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={TOOLTIP} formatter={(v: unknown) => formatCurrencyBRL(Number(v ?? 0))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar yAxisId="v" dataKey="income" name="Receitas" fill={INCOME} radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar yAxisId="v" dataKey="expense" name="Despesas" fill={EXPENSE} radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Line yAxisId="b" type="monotone" dataKey="balance" name="Saldo em contas" stroke={BALANCE} strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </CardContent>
        <CardContent className="grid grid-cols-3 gap-px overflow-hidden rounded-b-xl border-t bg-border text-center">
          <Cell3 label="Entradas" value={formatCurrencyBRL(cashFlow.totalIncome)} cls="text-emerald-600" />
          <Cell3 label="Saídas" value={formatCurrencyBRL(cashFlow.totalExpense)} cls="text-rose-600" />
          <Cell3 label="Resultado" value={formatCurrencyBRL(cashFlow.net)} cls={cashFlow.net >= 0 ? "text-emerald-600" : "text-rose-600"} sub={<Delta value={cashFlow.netDelta} />} />
        </CardContent>
      </Card>

      {/* DESPESAS POR CATEGORIA */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Despesas por categoria</CardTitle><CardDescription>Maiores gastos em {monthLabel}. {categoryComparison.length} categoria(s).</CardDescription></CardHeader>
          <CardContent className="h-64">
            {pieData.length === 0 ? <div className="flex h-full items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">Sem despesas no período.</div> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={2}>{pieData.map((c, i) => <Cell key={c.name} fill={c.color && c.color !== "#64748b" ? c.color : PIE_COLORS[i % PIE_COLORS.length]} />)}</Pie><Tooltip contentStyle={TOOLTIP} formatter={(v: unknown) => formatCurrencyBRL(Number(v ?? 0))} /></PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Maiores gastos & variação</CardTitle><CardDescription>Categoria · mês atual vs anterior.</CardDescription></CardHeader>
          <CardContent className="space-y-1.5">
            {topCats.length === 0 ? <p className="text-sm text-muted-foreground">Sem despesas.</p> : topCats.map((c) => (
              <div key={c.name} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm">
                <span className="inline-flex min-w-0 items-center gap-2"><span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} /><span className="truncate">{c.name}</span></span>
                <span className="flex shrink-0 items-center gap-2"><span className="tabular-nums">{formatCurrencyBRL(c.total)}</span><Delta value={c.delta} /></span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* PATRIMÔNIO */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><PiggyBank className="size-4" />Patrimônio líquido</CardTitle><CardDescription>Composição (sem duplicar valores).</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            <p className="text-3xl font-semibold tabular-nums">{formatCurrencyBRL(netWorth.netWorth)}</p>
            <Row label="Dinheiro em contas" value={formatCurrencyBRL(netWorth.cash)} />
            <Row label="Investimentos" value={formatCurrencyBRL(netWorth.investments)} />
            <Row label="Outros ativos" value={formatCurrencyBRL(netWorth.otherAssets)} />
            <Row label="Dívidas & passivos" value={`− ${formatCurrencyBRL(netWorth.liabilities)}`} cls="text-rose-600" />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Evolução patrimonial</CardTitle><CardDescription>Patrimônio líquido ao fim de cada mês. Reconstruído: saldo em contas + investimentos históricos; outros ativos, dívidas e a pagar usam valor atual. Patrimônio atual na composição acima.</CardDescription></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={netWorthEvolution.map((p) => ({ month: p.month.slice(5), netWorth: p.netWorth }))} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" /><XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tickMargin={6} /><YAxis fontSize={10} width={48} tickLine={false} axisLine={false} tickFormatter={moneyTick} /><Tooltip contentStyle={TOOLTIP} formatter={(v: unknown) => formatCurrencyBRL(Number(v ?? 0))} /><Line type="monotone" dataKey="netWorth" name="Patrimônio líquido" stroke={BALANCE} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* INVESTIMENTOS */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0"><div><CardTitle className="text-base inline-flex items-center gap-2"><TrendingUp className="size-4" />Investimentos</CardTitle><CardDescription>Valor investido vs valor atual + rentabilidade.</CardDescription></div></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Cell3 label="Investido" value={formatCurrencyBRL(investments.investedTotal)} />
            <Cell3 label="Valor atual" value={formatCurrencyBRL(investments.currentTotal)} />
            <Cell3 label="Ganho" value={formatCurrencyBRL(investments.gainTotal)} cls={investments.gainTotal >= 0 ? "text-emerald-600" : "text-rose-600"} />
            <Cell3 label="Rentabilidade" value={`${investments.gainPctTotal}%`} cls={investments.gainPctTotal >= 0 ? "text-emerald-600" : "text-rose-600"} />
          </div>
          {investments.items.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={investments.items.slice(0, 8).map((i) => ({ name: i.name.slice(0, 10), invested: i.invested, current: i.current }))} margin={{ top: 8, right: 8, left: 8, bottom: 16 }}><CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" /><XAxis dataKey="name" fontSize={9} tickLine={false} axisLine={false} /><YAxis fontSize={10} width={48} tickLine={false} axisLine={false} tickFormatter={moneyTick} /><Tooltip contentStyle={TOOLTIP} formatter={(v: unknown) => formatCurrencyBRL(Number(v ?? 0))} /><Bar dataKey="invested" name="Investido" fill="#64748b" radius={[4, 4, 0, 0]} maxBarSize={16} /><Bar dataKey="current" name="Atual" fill={INVEST} radius={[4, 4, 0, 0]} maxBarSize={16} /></BarChart></ResponsiveContainer></div>
              <div className="space-y-1.5">{investments.items.slice(0, 6).map((i) => (<div key={i.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm"><span className="min-w-0 truncate">{i.name}<span className="ml-1 text-[10px] text-muted-foreground">{i.type}</span></span><span className="flex shrink-0 items-center gap-2"><span className="tabular-nums">{formatCurrencyBRL(i.current)}</span><span className={`text-[11px] ${i.gainPct >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{i.gainPct}%</span></span></div>))}</div>
            </div>
          ) : <p className="text-sm text-muted-foreground">Nenhum investimento registrado.</p>}
          {investmentMoves.some((m) => m.aporte || m.resgate || m.rendimento) ? (
            <div className="h-48"><p className="mb-1 text-xs font-medium text-muted-foreground">Evolução dos movimentos (aporte/resgate/rendimento)</p><ResponsiveContainer width="100%" height="100%"><BarChart data={investmentMoves.map((m) => ({ month: m.month.slice(5), aporte: m.aporte, resgate: m.resgate, rendimento: m.rendimento }))} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" /><XAxis dataKey="month" fontSize={9} tickLine={false} axisLine={false} /><YAxis fontSize={10} width={44} tickLine={false} axisLine={false} tickFormatter={moneyTick} /><Tooltip contentStyle={TOOLTIP} formatter={(v: unknown) => formatCurrencyBRL(Number(v ?? 0))} /><Bar dataKey="aporte" name="Aporte" fill={INVEST} radius={[3, 3, 0, 0]} maxBarSize={12} /><Bar dataKey="resgate" name="Resgate" fill={EXPENSE} radius={[3, 3, 0, 0]} maxBarSize={12} /><Bar dataKey="rendimento" name="Rendimento" fill={INCOME} radius={[3, 3, 0, 0]} maxBarSize={12} /></BarChart></ResponsiveContainer></div>
          ) : null}
        </CardContent>
      </Card>

      {/* indicadores extra */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cell3 label="A pagar" value={formatCurrencyBRL(netWorth.payablesPending)} cls="text-rose-600" />
        <Cell3 label="Dívidas" value={formatCurrencyBRL(netWorth.liabilities - netWorth.payablesPending)} cls="text-rose-600" />
        <Cell3 label="Outros ativos" value={formatCurrencyBRL(netWorth.otherAssets)} />
        <Cell3 label="Contas" value={formatCurrencyBRL(netWorth.cash)} />
      </div>
    </div>
  );
}

function Cell3({ label, value, cls, sub }: { label: string; value: React.ReactNode; cls?: string; sub?: React.ReactNode }) {
  return <div className="bg-card p-3"><p className="text-[11px] text-muted-foreground">{label}</p><p className={`mt-1 text-base font-semibold tabular-nums ${cls ?? ""}`}>{value}</p>{sub ? <div className="mt-0.5">{sub}</div> : null}</div>;
}
function Row({ label, value, cls }: { label: string; value: string; cls?: string }) { return <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{label}</span><span className={`tabular-nums ${cls ?? ""}`}>{value}</span></div>; }
