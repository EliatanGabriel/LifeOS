import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getFinanceAccounts, getFinanceCategories, getTransactions } from "@/features/finance/queries";
import { createTransactionAction, createTransferAction, deleteTransactionAction, createFinanceCategoryAction, deleteFinanceCategoryAction } from "@/features/finance/actions";
import { formatCurrencyBRL } from "@/lib/utils";

export default async function FinanceTransactionsPage() {
  const [accounts, categories, txRows] = await Promise.all([getFinanceAccounts(), getFinanceCategories(), getTransactions(300)]);
  async function addTx(fd: FormData) { "use server"; await createTransactionAction(fd); }
  async function addTransfer(fd: FormData) { "use server"; await createTransferAction(fd); }
  async function delTx(fd: FormData) { "use server"; await deleteTransactionAction(String(fd.get("id"))); }
  async function addCat(fd: FormData) { "use server"; await createFinanceCategoryAction(fd); }
  async function delCat(fd: FormData) { "use server"; await deleteFinanceCategoryAction(String(fd.get("id"))); }

  return (
    <div className="space-y-6">
      <PageHeader title="Movimentações" description="Registre receitas, despesas e transferências." />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card><CardHeader><CardTitle className="text-base">Nova receita/despesa</CardTitle></CardHeader><CardContent><form action={addTx} className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label>Tipo</Label><select name="type" className="h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="expense">Despesa</option><option value="income">Receita</option></select></div><div className="space-y-2"><Label>Valor (R$)</Label><Input name="amount" type="number" step="0.01" min="0.01" required /></div></div>
          <div className="space-y-2"><Label>Descrição</Label><Input name="description" required maxLength={160} /></div>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label>Data</Label><Input name="date" type="date" required /></div><div className="space-y-2"><Label>Conta</Label><select name="accountId" className="h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="">Sem conta</option>{accounts.filter(a=>!a.archivedAt).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div></div>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label>Categoria</Label><select name="categoryId" className="h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="">Sem categoria</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name} ({c.kind})</option>)}</select></div><div className="space-y-2"><Label>Pagamento/fonte</Label><Input name="paymentMethod" placeholder="Pix, cartão, salário..." /></div></div>
          <div className="space-y-2"><Label>Observações</Label><Input name="notes" /></div>
          <Button type="submit">Salvar</Button>
        </form></CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">Transferência entre contas</CardTitle></CardHeader><CardContent><form action={addTransfer} className="space-y-3">
          <div className="space-y-2"><Label>Valor (R$)</Label><Input name="amount" type="number" step="0.01" min="0.01" required /></div>
          <div className="space-y-2"><Label>De</Label><select name="fromAccountId" className="h-9 w-full rounded-md border bg-background px-3 text-sm" required><option value="">Selecione</option>{accounts.filter(a=>!a.archivedAt).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div className="space-y-2"><Label>Para</Label><select name="toAccountId" className="h-9 w-full rounded-md border bg-background px-3 text-sm" required><option value="">Selecione</option>{accounts.filter(a=>!a.archivedAt).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div className="space-y-2"><Label>Data</Label><Input name="date" type="date" required /></div>
          <div className="space-y-2"><Label>Descrição</Label><Input name="description" placeholder="Transferência" /></div>
          <Button type="submit">Transferir</Button>
        </form></CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">Categorias financeiras</CardTitle></CardHeader><CardContent className="space-y-3">
          <form action={addCat} className="space-y-2">
            <div className="space-y-2"><Label>Nome</Label><Input name="name" required /></div>
            <div className="grid grid-cols-2 gap-2"><div className="space-y-2"><Label>Tipo</Label><select name="kind" className="h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="expense">Despesa</option><option value="income">Receita</option><option value="both">Ambos</option></select></div><div className="space-y-2"><Label>Cor</Label><Input name="color" type="color" defaultValue="#64748b" /></div></div>
            <input type="hidden" name="icon" value="Tag" />
            <Button type="submit" variant="secondary">Adicionar categoria</Button>
          </form>
          <div className="max-h-48 space-y-2 overflow-auto">
            {categories.map(c=> (<div key={c.id} className="flex items-center justify-between gap-2 rounded border px-2 py-1.5 text-sm"><span className="inline-flex items-center gap-2"><span className="size-2 rounded-full" style={{backgroundColor:c.color}} />{c.name} <span className="text-muted-foreground text-xs">({c.kind})</span></span><form action={delCat}><input type="hidden" name="id" value={c.id} /><button className="text-xs text-muted-foreground hover:text-destructive">Excluir</button></form></div>))}
          </div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Histórico</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {txRows.length===0 ? <p className="text-sm text-muted-foreground">Sem movimentações.</p> : txRows.map(({tx, categoryName, accountName}) => (
            <div key={tx.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0"><p className="text-sm font-medium truncate">{tx.description}</p><p className="text-xs text-muted-foreground">{tx.date} • {tx.type} • {categoryName ?? "sem categoria"} {accountName?`• ${accountName}`:""}</p></div>
              <div className="flex items-center gap-3">
                <span className={`text-sm font-medium ${tx.type==="income"?"text-emerald-600 dark:text-emerald-400":tx.type==="expense"?"text-rose-600 dark:text-rose-400":"text-muted-foreground"}`}>{tx.type==="income"?"+":tx.type==="expense"?"-":""}{formatCurrencyBRL(tx.amountCents)}</span>
                <form action={delTx}><input type="hidden" name="id" value={tx.id} /><Button type="submit" variant="ghost" size="sm">Excluir</Button></form>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
