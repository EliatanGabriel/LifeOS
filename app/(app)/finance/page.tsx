import Link from "next/link";
import { ArrowRight, Wallet, CreditCard, TrendingUp, PiggyBank, Landmark, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getFinanceSummary, getTransactions, getPayables, getReceivables, getCards, getCardCharges } from "@/features/finance/queries";
import { getCashFlow, getExpenseCategoryComparison, getNetWorthBreakdown, getInvestmentsView, getInvestmentMovesSeries, getNetWorthEvolution } from "@/features/finance/analytics";
import { FinanceDashboard } from "@/features/finance/components/finance-dashboard";
import { monthKey } from "@/features/finance/utils";
import { formatCurrencyBRL, todayISO } from "@/lib/utils";

const CASHFLOW_OPTIONS = [1, 3, 6, 12] as const;

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ cashflow?: string | string[]; categoryMonth?: string | string[] }> }) {
  const sp = await searchParams;
  const cashflowRaw = Array.isArray(sp.cashflow) ? sp.cashflow[0] : sp.cashflow;
  const cashflowMonths = CASHFLOW_OPTIONS.includes(Number(cashflowRaw) as (typeof CASHFLOW_OPTIONS)[number]) ? Number(cashflowRaw) : 12;
  const categoryRaw = Array.isArray(sp.categoryMonth) ? sp.categoryMonth[0] : sp.categoryMonth;
  const today = todayISO();
  const currentMonth = monthKey(today);

  const summary = await getFinanceSummary();
  const [txRows, payables, , cards, charges, cashFlow, netWorth, investments, investmentMoves] = await Promise.all([
    getTransactions(8),
    getPayables(),
    getReceivables(),
    getCards(),
    getCardCharges(),
    getCashFlow(cashflowMonths),
    getNetWorthBreakdown(summary), // reusa summary; não recalcula
    getInvestmentsView(),
    getInvestmentMovesSeries(cashflowMonths),
  ]);
  const netWorthEvolution = await getNetWorthEvolution(cashFlow, netWorth.otherAssets, netWorth.liabilities - netWorth.payablesPending, netWorth.payablesPending);

  const categoryMonth = categoryRaw && /^\d{4}-\d{2}$/.test(categoryRaw) ? categoryRaw : currentMonth;
  const categoryComparison = await getExpenseCategoryComparison(categoryMonth);

  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(summary.month + "-01T00:00:00"));
  const catMonthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(categoryMonth + "-01T00:00:00"));
  const cardOpen = charges.filter((c) => c.status !== "paid").reduce((a, b) => a + (b.amountCents - b.paidCents), 0);
  const upcomingPayables = payables.filter((p) => (p.p.status === "pending" || p.p.status === "partial") && p.p.dueDate >= today).slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader title="Finanças" description={`Visão geral de ${monthLabel}. Situação atual, fluxo de caixa, despesas, patrimônio e investimentos.`} action={<Link href="/finance/transactions" className={buttonVariants()}><ReceiptText className="size-4" />Movimentações</Link>} />

      {/* 1. RESUMO FINANCEIRO */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Saldo total</p><p className="mt-2 text-3xl font-semibold tabular-nums">{formatCurrencyBRL(summary.totalBalance)}</p><p className="mt-1 text-xs text-muted-foreground">Contas ativas</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Receitas do mês</p><p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{formatCurrencyBRL(summary.income)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Despesas do mês</p><p className="mt-2 text-3xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">{formatCurrencyBRL(summary.expense)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Investimentos</p><p className="mt-2 text-3xl font-semibold tabular-nums">{formatCurrencyBRL(summary.investedCurrent)}</p><p className="mt-1 text-xs text-muted-foreground">Investido {formatCurrencyBRL(summary.invested)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Patrimônio líquido</p><p className={`mt-2 text-3xl font-semibold tabular-nums ${summary.netWorth >= 0 ? "" : "text-rose-600"}`}>{formatCurrencyBRL(summary.netWorth)}</p><p className="mt-1 text-xs text-muted-foreground">Resultado mês {formatCurrencyBRL(summary.result)}</p></CardContent></Card>
      </div>

      {/* período do fluxo de caixa */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Fluxo de caixa &amp; patrimônio</p>
        <nav aria-label="Período" className="flex flex-wrap gap-1.5">
          {CASHFLOW_OPTIONS.map((n) => (
            <Link key={n} href={`/finance?cashflow=${n}&categoryMonth=${categoryMonth}`} className={`rounded-lg border px-3 py-1.5 text-xs ${cashflowMonths === n ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"}`}>{n === 1 ? "1 mês" : `${n} meses`}</Link>
          ))}
        </nav>
      </div>

      <FinanceDashboard
        cashFlow={cashFlow}
        categoryComparison={categoryComparison}
        netWorth={netWorth}
        netWorthEvolution={netWorthEvolution}
        investments={investments}
        investmentMoves={investmentMoves}
        monthLabel={catMonthLabel}
      />

      {/* obrigações */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">A pagar (pendente)</p><p className="mt-2 text-2xl font-semibold tabular-nums">{formatCurrencyBRL(summary.payablesPending)}</p><p className="mt-1 text-xs text-muted-foreground">{formatCurrencyBRL(summary.payablesOverdue)} atrasado</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">A receber</p><p className="mt-2 text-2xl font-semibold tabular-nums">{formatCurrencyBRL(summary.receivablesPending)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Faturas em aberto</p><p className="mt-2 text-2xl font-semibold tabular-nums">{formatCurrencyBRL(cardOpen)}</p><p className="mt-1 text-xs text-muted-foreground">{cards.length} cartão(ões)</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Resultado mensal</p><p className={`mt-2 text-2xl font-semibold tabular-nums ${summary.result >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{formatCurrencyBRL(summary.result)}</p></CardContent></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0"><div><CardTitle className="text-base">Movimentações recentes</CardTitle><CardDescription>Últimos lançamentos.</CardDescription></div><Link href="/finance/transactions" className={buttonVariants({ variant: "ghost", size: "sm" })}>Ver tudo <ArrowRight className="size-4" /></Link></CardHeader>
          <CardContent className="space-y-2">
            {txRows.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma movimentação ainda.</p> : txRows.map(({ tx, categoryName, accountName }) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <div className="min-w-0"><p className="truncate text-sm font-medium">{tx.description}</p><p className="text-[11px] text-muted-foreground">{tx.date} • {categoryName ?? (tx.type === "transfer" ? "Transferência" : "Sem categoria")}{accountName ? ` • ${accountName}` : ""}</p></div>
                <span className={`text-sm font-medium tabular-nums ${tx.type === "income" ? "text-emerald-600 dark:text-emerald-400" : tx.type === "expense" ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"}`}>{tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}{formatCurrencyBRL(tx.amountCents)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">A pagar em breve</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {upcomingPayables.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma conta pendente.</p> : upcomingPayables.map(({ p }) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"><span className="truncate">{p.description}</span><span className="text-xs text-muted-foreground">{p.dueDate}</span></div>
            ))}
            <Link href="/finance/accounts" className="inline-flex pt-2 text-sm text-primary hover:underline">Gerenciar contas e pagamentos</Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Link href="/finance/accounts" className="rounded-xl border p-4 transition-colors hover:bg-muted/30"><div className="flex items-center gap-2 font-medium"><Landmark className="size-4" />Contas e carteiras</div><p className="mt-1 text-sm text-muted-foreground">Saldos, transferências e extrato.</p></Link>
        <Link href="/finance/transactions" className="rounded-xl border p-4 transition-colors hover:bg-muted/30"><div className="flex items-center gap-2 font-medium"><ReceiptText className="size-4" />Receitas e despesas</div><p className="mt-1 text-sm text-muted-foreground">Lançamentos e histórico.</p></Link>
        <Link href="/finance/cards" className="rounded-xl border p-4 transition-colors hover:bg-muted/30"><div className="flex items-center gap-2 font-medium"><CreditCard className="size-4" />Cartões de crédito</div><p className="mt-1 text-sm text-muted-foreground">Compras, parcelas e faturas.</p></Link>
        <Link href="/finance/budgets" className="rounded-xl border p-4 transition-colors hover:bg-muted/30"><div className="flex items-center gap-2 font-medium"><Wallet className="size-4" />Orçamentos</div><p className="mt-1 text-sm text-muted-foreground">Planejado vs realizado por categoria.</p></Link>
        <Link href="/finance/investments" className="rounded-xl border p-4 transition-colors hover:bg-muted/30"><div className="flex items-center gap-2 font-medium"><TrendingUp className="size-4" />Investimentos</div><p className="mt-1 text-sm text-muted-foreground">Carteira, aportes e rentabilidade.</p></Link>
        <Link href="/finance/reports" className="rounded-xl border p-4 transition-colors hover:bg-muted/30"><div className="flex items-center gap-2 font-medium"><PiggyBank className="size-4" />Patrimônio e relatórios</div><p className="mt-1 text-sm text-muted-foreground">Ativos, dívidas e evolução.</p></Link>
      </div>
    </div>
  );
}
