import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeCategories, financeTransactions, financePayables, financeReceivables, financeCreditCards, financeCardPurchases, financeCardCharges, financeBudgets, financeInvestments, financeAssets, financeLiabilities, financeGoalLinks, financeGoalContributions, goals } from "@/db/schema";
import { todayISO } from "@/lib/utils";
import { monthKey } from "./utils";

export async function getFinanceAccounts(){ return db.select().from(financeAccounts).orderBy(asc(financeAccounts.archivedAt), asc(financeAccounts.name)).all(); }
export async function getFinanceCategories(){ return db.select().from(financeCategories).orderBy(asc(financeCategories.name)).all(); }
export async function getTransactions(limit=200){ return db.select({ tx: financeTransactions, accountName: financeAccounts.name, categoryName: financeCategories.name, categoryColor: financeCategories.color }).from(financeTransactions).leftJoin(financeAccounts, eq(financeTransactions.accountId, financeAccounts.id)).leftJoin(financeCategories, eq(financeTransactions.categoryId, financeCategories.id)).orderBy(desc(financeTransactions.date), desc(financeTransactions.createdAt)).limit(limit).all(); }
export async function getTransactionsInRange(start:string,end:string){
  return db.select({ tx: financeTransactions, accountName: financeAccounts.name, categoryName: financeCategories.name, categoryColor: financeCategories.color }).from(financeTransactions).leftJoin(financeAccounts, eq(financeTransactions.accountId, financeAccounts.id)).leftJoin(financeCategories, eq(financeTransactions.categoryId, financeCategories.id)).where(and(gte(financeTransactions.date,start), lte(financeTransactions.date,end))).orderBy(desc(financeTransactions.date), desc(financeTransactions.createdAt)).all();
}
export async function getPayables(){ return db.select({ p: financePayables, categoryName: financeCategories.name, accountName: financeAccounts.name }).from(financePayables).leftJoin(financeCategories, eq(financePayables.categoryId, financeCategories.id)).leftJoin(financeAccounts, eq(financePayables.accountId, financeAccounts.id)).orderBy(asc(financePayables.dueDate), desc(financePayables.createdAt)).all(); }
export async function getReceivables(){ return db.select({ r: financeReceivables, accountName: financeAccounts.name }).from(financeReceivables).leftJoin(financeAccounts, eq(financeReceivables.accountId, financeAccounts.id)).orderBy(asc(financeReceivables.dueDate), desc(financeReceivables.createdAt)).all(); }
export async function getCards(){ return db.select().from(financeCreditCards).orderBy(asc(financeCreditCards.name)).all(); }
export async function getCardPurchases(){ return db.select({ p: financeCardPurchases, cardName: financeCreditCards.name, categoryName: financeCategories.name }).from(financeCardPurchases).leftJoin(financeCreditCards, eq(financeCardPurchases.cardId, financeCreditCards.id)).leftJoin(financeCategories, eq(financeCardPurchases.categoryId, financeCategories.id)).orderBy(desc(financeCardPurchases.purchaseDate), desc(financeCardPurchases.createdAt)).all(); }
export async function getCardCharges(){ return db.select().from(financeCardCharges).all(); }
export async function getBudgets(month:string){ return db.select({ b: financeBudgets, categoryName: financeCategories.name }).from(financeBudgets).leftJoin(financeCategories, eq(financeBudgets.categoryId, financeCategories.id)).where(eq(financeBudgets.month, month)).all(); }
export async function getInvestments(){ return db.select().from(financeInvestments).orderBy(desc(financeInvestments.createdAt)).all(); }
export async function getAssets(){ return db.select().from(financeAssets).orderBy(asc(financeAssets.name)).all(); }
export async function getLiabilities(){ return db.select().from(financeLiabilities).orderBy(asc(financeLiabilities.name)).all(); }
export async function getGoalLinks(){ return db.select({ link: financeGoalLinks, goalTitle: goals.title }).from(financeGoalLinks).leftJoin(goals, eq(financeGoalLinks.goalId, goals.id)).orderBy(desc(financeGoalLinks.createdAt)).all(); }
export async function getGoalContributions(linkId:string){ return db.select().from(financeGoalContributions).where(eq(financeGoalContributions.linkId, linkId)).orderBy(desc(financeGoalContributions.date)).all(); }

export async function getFinanceSummary(month?: string) {
  const m = month ?? monthKey(todayISO());
  const start = `${m}-01`; const end = `${m}-31`;
  const txs = await getTransactionsInRange(start,end);
  const income = txs.filter(x=>x.tx.type==="income" && x.tx.status==="paid").reduce((a,b)=>a+b.tx.amountCents,0);
  const expense = txs.filter(x=>x.tx.type==="expense" && x.tx.status==="paid").reduce((a,b)=>a+b.tx.amountCents,0);
  const accounts = await getFinanceAccounts();
  const allTx = db.select().from(financeTransactions).all();
  const balances = accounts.map((a)=>{
    let bal = a.initialBalanceCents;
    for(const t of allTx){
      if (t.status !== "paid") continue;
      if (t.type === "income" && t.accountId === a.id) bal += t.amountCents;
      if (t.type === "expense" && t.accountId === a.id) bal -= t.amountCents;
      if (t.type === "transfer" && t.accountId === a.id) bal -= t.amountCents;
      if (t.type === "transfer" && t.toAccountId === a.id) bal += t.amountCents;
      if (t.type === "card_payment" && t.accountId === a.id) bal -= t.amountCents;
    }
    return { ...a, balanceCents: bal };
  });
  const totalBalance = balances.filter(a=>!a.archivedAt).reduce((a,b)=>a+b.balanceCents,0);
  const payables = await getPayables();
  const receivables = await getReceivables();
  const payablesPending = payables.filter(x=>x.p.status==="pending"||x.p.status==="partial").reduce((a,b)=>a+(b.p.amountCents-b.p.paidCents),0);
  const payablesOverdue = payables.filter(x=>(x.p.status==="pending"||x.p.status==="partial") && x.p.dueDate < todayISO()).reduce((a,b)=>a+(b.p.amountCents-b.p.paidCents),0);
  const receivablesPending = receivables.filter(x=>x.r.status==="pending"||x.r.status==="partial").reduce((a,b)=>a+(b.r.amountCents-b.r.receivedCents),0);
  const investments = await getInvestments();
  const invested = investments.reduce((a,b)=>a+b.investedCents,0);
  const investedCurrent = investments.reduce((a,b)=>a+b.currentCents,0);
  const assets = await getAssets();
  const liabilities = await getLiabilities();
  const extraAssets = assets.reduce((a,b)=>a+b.valueCents,0);
  const extraLiabs = liabilities.reduce((a,b)=>a+b.balanceCents,0);
  const netWorth = totalBalance + investedCurrent + extraAssets - extraLiabs - payablesPending;
  return { month:m, income, expense, result: income-expense, balances, totalBalance, payablesPending, payablesOverdue, receivablesPending, invested, investedCurrent, netWorth };
}
