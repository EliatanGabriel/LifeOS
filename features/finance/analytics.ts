import { db } from "@/db";
import { schema } from "@/db";
import { eq } from "drizzle-orm";
import { todayISO } from "@/lib/utils";
import { monthKey, addMonthsKey } from "./utils";
import { getFinanceSummary, getFinanceAccounts } from "./queries";
import { getAssets, getLiabilities, getInvestments } from "./queries";
import { pctDelta } from "@/features/reports/period";

const { financeTransactions, financeCategories, financeInvestmentMoves } = schema;

export type CashFlowPoint = { month: string; income: number; expense: number; net: number; balanceEnd: number };
export type CashFlow = {
  points: CashFlowPoint[];
  totalIncome: number; totalExpense: number; net: number;
  prevIncome: number; prevExpense: number;
  incomeDelta: number | null; expenseDelta: number | null; netDelta: number | null;
};

function monthEnd(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${yearMonth}-${String(last).padStart(2, "0")}`;
}

/** fluxo de caixa mensal (dados reais, `paid`), com saldo acumulado e comparação com período anterior */
export async function getCashFlow(months = 12): Promise<CashFlow> {
  const today = todayISO();
  const currentKey = monthKey(today);
  const allTx = db.select().from(financeTransactions).where(eq(financeTransactions.status, "paid")).all();

  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) keys.push(addMonthsKey(currentKey, -i));

  // saldo acumulado de contas ao fim de cada mês (mesma lógica de getFinanceSummary, por corte de data)
  const accounts = await getFinanceAccounts();
  function balanceAt(date: string): number {
    let total = 0;
    for (const a of accounts) {
      if (a.archivedAt && a.archivedAt.slice(0, 10) <= date) continue;
      let bal = a.initialBalanceCents;
      for (const t of allTx) {
        if (t.date > date) continue;
        if (t.type === "income" && t.accountId === a.id) bal += t.amountCents;
        else if (t.type === "expense" && t.accountId === a.id) bal -= t.amountCents;
        else if (t.type === "transfer" && t.accountId === a.id) bal -= t.amountCents;
        else if (t.type === "transfer" && t.toAccountId === a.id) bal += t.amountCents;
        else if (t.type === "card_payment" && t.accountId === a.id) bal -= t.amountCents;
      }
      total += bal;
    }
    return total;
  }

  const points: CashFlowPoint[] = keys.map((k) => {
    const inRange = allTx.filter((t) => t.date.slice(0, 7) === k);
    const income = inRange.filter((t) => t.type === "income").reduce((a, t) => a + t.amountCents, 0);
    const expense = inRange.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0);
    return { month: k, income, expense, net: income - expense, balanceEnd: balanceAt(monthEnd(k) < today ? monthEnd(k) : today) };
  });

  const totalIncome = points.reduce((a, p) => a + p.income, 0);
  const totalExpense = points.reduce((a, p) => a + p.expense, 0);

  // período anterior equivalente (mesma quantidade de meses, imediatamente antes)
  const prevKeys = keys.map((k) => addMonthsKey(k, -months));
  const prevPoints = prevKeys.map((k) => {
    const inRange = allTx.filter((t) => t.date.slice(0, 7) === k);
    return {
      income: inRange.filter((t) => t.type === "income").reduce((a, t) => a + t.amountCents, 0),
      expense: inRange.filter((t) => t.type === "expense").reduce((a, t) => a + t.amountCents, 0),
    };
  });
  const prevIncome = prevPoints.reduce((a, p) => a + p.income, 0);
  const prevExpense = prevPoints.reduce((a, p) => a + p.expense, 0);

  return {
    points, totalIncome, totalExpense, net: totalIncome - totalExpense, prevIncome, prevExpense,
    incomeDelta: pctDelta(totalIncome, prevIncome),
    expenseDelta: pctDelta(totalExpense, prevExpense),
    netDelta: pctDelta(totalIncome - totalExpense, prevIncome - prevExpense),
  };
}

export type CategorySpend = { name: string; color: string; total: number; pct: number; count: number };

/** despesas pagas por categoria num intervalo (ordenado desc); 'Sem categoria' real */
export async function getExpenseByCategory(start: string, end: string): Promise<CategorySpend[]> {
  const rows = db.select({ tx: financeTransactions, categoryName: financeCategories.name, categoryColor: financeCategories.color })
    .from(financeTransactions).leftJoin(financeCategories, eq(financeTransactions.categoryId, financeCategories.id))
    .all()
    .filter((r) => r.tx.type === "expense" && r.tx.status === "paid" && r.tx.date >= start && r.tx.date <= end);

  const map = new Map<string, { color: string; total: number; count: number }>();
  for (const r of rows) {
    const name = r.categoryName ?? "Sem categoria";
    const cur = map.get(name) ?? { color: r.categoryColor ?? "#64748b", total: 0, count: 0 };
    cur.total += r.tx.amountCents; cur.count += 1; map.set(name, cur);
  }
  const list = [...map.entries()].map(([name, v]) => ({ name, color: v.color, total: v.total, count: v.count, pct: 0 })).sort((a, b) => b.total - a.total);
  const grand = list.reduce((a, c) => a + c.total, 0);
  for (const c of list) c.pct = grand ? Math.round((c.total / grand) * 100) : 0;
  return list;
}

/** comparação de despesas por categoria entre dois meses (mês atual vs anterior) */
export async function getExpenseCategoryComparison(month: string): Promise<Array<CategorySpend & { prevTotal: number; delta: number | null }>> {
  const start = `${month}-01`; const end = monthEnd(month);
  const prevMonth = addMonthsKey(month, -1);
  const [cur, prev] = await Promise.all([getExpenseByCategory(start, end), getExpenseByCategory(`${prevMonth}-01`, monthEnd(prevMonth))]);
  const prevMap = new Map(prev.map((c) => [c.name, c.total]));
  const names = new Set([...cur.map((c) => c.name), ...prev.map((c) => c.name)]);
  const out: Array<CategorySpend & { prevTotal: number; delta: number | null }> = [];
  for (const name of names) {
    const c = cur.find((x) => x.name === name);
    const prevTotal = prevMap.get(name) ?? 0;
    out.push({ name, color: c?.color ?? prev.find((x) => x.name === name)?.color ?? "#64748b", total: c?.total ?? 0, pct: c?.pct ?? 0, count: c?.count ?? 0, prevTotal, delta: pctDelta(c?.total ?? 0, prevTotal) });
  }
  return out.sort((a, b) => b.total - a.total);
}

/* ---------------- Patrimônio ---------------- */
export type NetWorthBreakdown = { cash: number; investments: number; invested: number; otherAssets: number; liabilities: number; payablesPending: number; netWorth: number };

export type FinanceSummary = Awaited<ReturnType<typeof getFinanceSummary>>;
export async function getNetWorthBreakdown(summaryArg?: FinanceSummary): Promise<NetWorthBreakdown> {
  const summary = summaryArg ?? (await getFinanceSummary());
  const [assets, liabilities] = await Promise.all([getAssets(), getLiabilities()]);
  const otherAssets = assets.reduce((a, x) => a + x.valueCents, 0);
  const extraLiabs = liabilities.reduce((a, x) => a + x.balanceCents, 0);
  return {
    cash: summary.totalBalance,
    investments: summary.investedCurrent,
    invested: summary.invested,
    otherAssets,
    liabilities: extraLiabs + summary.payablesPending,
    payablesPending: summary.payablesPending,
    netWorth: summary.netWorth,
  };
}

/** evolução do saldo em contas (contas) ao fim de cada mês — dado real reconstruído */
export async function getTotalBalanceEvolution(months = 12): Promise<Array<{ month: string; totalBalance: number }>> {
  const flow = await getCashFlow(months);
  return flow.points.map((p) => ({ month: p.month, totalBalance: p.balanceEnd }));
}

/**
 * Evolução patrimonial (netWorth) ao fim de cada mês.
 * Reconstruído: saldo em contas + investedCurrent histórico (finance_investment_moves: aporte +, resgate −, rendimento +).
 * Sem alterar getFinanceSummary. outros ativos, dívidas e a pagar usam valor atual (não há histórico/snapshot no banco); identificado.
 */
export async function getNetWorthEvolution(
  cashFlow: CashFlow,
  otherAssets: number,
  extraLiabilities: number,
  payablesPending: number,
): Promise<Array<{ month: string; netWorth: number; cash: number; investedCurrent: number }>> {
  const investments = await getInvestments();
  const moves = db.select().from(financeInvestmentMoves).all();
  const today = todayISO();

  function investedCurrentAt(date: string): number {
    let total = 0;
    for (const inv of investments) {
      if (inv.createdAt.slice(0, 10) > date) continue;
      let cur = inv.currentCents;
      for (const m of moves) {
        if (m.investmentId !== inv.id) continue;
        if (m.date.slice(0, 10) <= date) continue; // só movimentos depois do corte
        if (m.kind === "aporte") cur -= m.amountCents;
        else if (m.kind === "resgate") cur += m.amountCents;
        else if (m.kind === "rendimento") cur -= m.amountCents;
      }
      total += Math.max(0, cur);
    }
    return total;
  }

  return cashFlow.points.map((p) => {
    const me = monthEnd(p.month); const cutoff = me < today ? me : today;
    const cash = p.balanceEnd; const investedCurrent = investedCurrentAt(cutoff);
    return { month: p.month, netWorth: cash + investedCurrent + otherAssets - extraLiabilities - payablesPending, cash, investedCurrent };
  });
}

/* ---------------- Investimentos ---------------- */
export type InvestmentView = { id: string; name: string; type: string; institution: string | null; invested: number; current: number; gain: number; gainPct: number; appliedAt: string | null };
export type InvestmentsSummary = { items: InvestmentView[]; investedTotal: number; currentTotal: number; gainTotal: number; gainPctTotal: number };

export async function getInvestmentsView(): Promise<InvestmentsSummary> {
  const rows = await getInvestments();
  const items: InvestmentView[] = rows.map((r) => ({
    id: r.id, name: r.name, type: r.type, institution: r.institution,
    invested: r.investedCents, current: r.currentCents, gain: r.currentCents - r.investedCents,
    gainPct: r.investedCents ? Math.round(((r.currentCents - r.investedCents) / r.investedCents) * 1000) / 10 : 0,
    appliedAt: r.appliedAt,
  })).sort((a, b) => b.current - a.current);
  const investedTotal = items.reduce((a, i) => a + i.invested, 0);
  const currentTotal = items.reduce((a, i) => a + i.current, 0);
  return { items, investedTotal, currentTotal, gainTotal: currentTotal - investedTotal, gainPctTotal: investedTotal ? Math.round(((currentTotal - investedTotal) / investedTotal) * 1000) / 10 : 0 };
}

export type InvestmentMovePoint = { month: string; aporte: number; resgate: number; rendimento: number };

/** evolução dos movimentos de investimento (aporte/resgate/rendimento) por mês */
export async function getInvestmentMovesSeries(months = 12): Promise<InvestmentMovePoint[]> {
  const currentKey = monthKey(todayISO());
  const moves = db.select().from(financeInvestmentMoves).all();
  const keys: string[] = []; for (let i = months - 1; i >= 0; i--) keys.push(addMonthsKey(currentKey, -i));
  return keys.map((k) => {
    const inMonth = moves.filter((m) => m.date.slice(0, 7) === k);
    return {
      month: k,
      aporte: inMonth.filter((m) => m.kind === "aporte").reduce((a, m) => a + m.amountCents, 0),
      resgate: inMonth.filter((m) => m.kind === "resgate").reduce((a, m) => a + m.amountCents, 0),
      rendimento: inMonth.filter((m) => m.kind === "rendimento").reduce((a, m) => a + m.amountCents, 0),
    };
  });
}
