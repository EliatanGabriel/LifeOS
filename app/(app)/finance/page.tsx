import Link from "next/link";
import { ArrowRight, Wallet, CreditCard, TrendingUp, PiggyBank, Landmark, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getFinanceSummary, getTransactions, getPayables, getReceivables, getCards, getCardCharges } from "@/features/finance/queries";
import { formatCurrencyBRL, todayISO } from "@/lib/utils";

export default async function FinancePage() {
  const [summary, txRows, payables, receivables, cards, charges] = await Promise.all([getFinanceSummary(), getTransactions(8), getPayables(), getReceivables(), getCards(), getCardCharges()]);
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(summary.month+"-01T00:00:00"));
  const cardOpen = charges.filter(c=>c.status!=="paid").reduce((a,b)=>a+(b.amountCents-b.paidCents),0);
  const upcomingPayables = payables.filter(p=> (p.p.status==="pending"||p.p.status==="partial") && p.p.dueDate >= todayISO()).slice(0,5);

  return (
    <div className="space-y-6">
      <PageHeader title="Finanças" description={`Visão geral de ${monthLabel}.`} action={<Link href="/finance/transactions" className={buttonVariants()}><ReceiptText className="size-4" />Movimentações</Link>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Saldo total</p><p className="mt-2 text-3xl font-semibold">{formatCurrencyBRL(summary.totalBalance)}</p><p className="text-xs text-muted-foreground mt-1">Contas ativas</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Receitas do mês</p><p className="mt-2 text-3xl font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrencyBRL(summary.income)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Despesas do mês</p><p className="mt-2 text-3xl font-semibold text-rose-600 dark:text-rose-400">{formatCurrencyBRL(summary.expense)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Resultado mensal</p><p className={`mt-2 text-3xl font-semibold ${summary.result>=0?"text-emerald-600 dark:text-emerald-400":"text-rose-600 dark:text-rose-400"}`}>{formatCurrencyBRL(summary.result)}</p></CardContent></Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">A pagar (pendente)</p><p className="mt-2 text-2xl font-semibold">{formatCurrencyBRL(summary.payablesPending)}</p><p className="text-xs text-muted-foreground mt-1">{formatCurrencyBRL(summary.payablesOverdue)} atrasado</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">A receber</p><p className="mt-2 text-2xl font-semibold">{formatCurrencyBRL(summary.receivablesPending)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Faturas em aberto</p><p className="mt-2 text-2xl font-semibold">{formatCurrencyBRL(cardOpen)}</p><p className="text-xs text-muted-foreground mt-1">{cards.length} cartão(ões)</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Patrimônio líquido</p><p className="mt-2 text-2xl font-semibold">{formatCurrencyBRL(summary.netWorth)}</p><p className="text-xs text-muted-foreground mt-1">Investido: {formatCurrencyBRL(summary.investedCurrent)}</p></CardContent></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0"><div><CardTitle className="text-base">Movimentações recentes</CardTitle><CardDescription>Últimos lançamentos.</CardDescription></div><Link href="/finance/transactions" className={buttonVariants({variant:"ghost",size:"sm"})}>Ver tudo <ArrowRight className="size-4" /></Link></CardHeader>
          <CardContent className="space-y-2">
            {txRows.length===0 ? <p className="text-sm text-muted-foreground">Nenhuma movimentação ainda.</p> : txRows.map(({tx, categoryName, accountName}) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <div className="min-w-0"><p className="text-sm font-medium truncate">{tx.description}</p><p className="text-[11px] text-muted-foreground">{tx.date} • {categoryName ?? (tx.type==="transfer"?"Transferência":"Sem categoria")}{accountName?` • ${accountName}`:""}</p></div>
                <span className={`text-sm font-medium ${tx.type==="income"?"text-emerald-600 dark:text-emerald-400":tx.type==="expense"?"text-rose-600 dark:text-rose-400":"text-muted-foreground"}`}>{tx.type==="income"?"+":tx.type==="expense"?"-":""}{formatCurrencyBRL(tx.amountCents)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">A pagar em breve</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {upcomingPayables.length===0 ? <p className="text-sm text-muted-foreground">Nenhuma conta pendente.</p> : upcomingPayables.map(({p})=> (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"><span className="truncate">{p.description}</span><span className="text-muted-foreground text-xs">{p.dueDate}</span></div>
            ))}
            <Link href="/finance/accounts" className="inline-flex text-sm text-primary hover:underline pt-2">Gerenciar contas e pagamentos</Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Link href="/finance/accounts" className="rounded-xl border p-4 hover:bg-muted/30 transition-colors"><div className="flex items-center gap-2 font-medium"><Landmark className="size-4" />Contas e carteiras</div><p className="mt-1 text-sm text-muted-foreground">Saldos, transferências e extrato.</p></Link>
        <Link href="/finance/transactions" className="rounded-xl border p-4 hover:bg-muted/30 transition-colors"><div className="flex items-center gap-2 font-medium"><ReceiptText className="size-4" />Receitas e despesas</div><p className="mt-1 text-sm text-muted-foreground">Lançamentos e histórico.</p></Link>
        <Link href="/finance/cards" className="rounded-xl border p-4 hover:bg-muted/30 transition-colors"><div className="flex items-center gap-2 font-medium"><CreditCard className="size-4" />Cartões de crédito</div><p className="mt-1 text-sm text-muted-foreground">Compras, parcelas e faturas.</p></Link>
        <Link href="/finance/budgets" className="rounded-xl border p-4 hover:bg-muted/30 transition-colors"><div className="flex items-center gap-2 font-medium"><Wallet className="size-4" />Orçamentos</div><p className="mt-1 text-sm text-muted-foreground">Planejado vs realizado por categoria.</p></Link>
        <Link href="/finance/investments" className="rounded-xl border p-4 hover:bg-muted/30 transition-colors"><div className="flex items-center gap-2 font-medium"><TrendingUp className="size-4" />Investimentos</div><p className="mt-1 text-sm text-muted-foreground">Carteira, aportes e rentabilidade.</p></Link>
        <Link href="/finance/reports" className="rounded-xl border p-4 hover:bg-muted/30 transition-colors"><div className="flex items-center gap-2 font-medium"><PiggyBank className="size-4" />Patrimônio e relatórios</div><p className="mt-1 text-sm text-muted-foreground">Ativos, dívidas e evolução.</p></Link>
      </div>
    </div>
  );
}
