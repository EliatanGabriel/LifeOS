"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeCategories, financeTransactions, financePayables, financeReceivables, financeCreditCards, financeCardPurchases, financeCardCharges, financeBudgets, financeInvestments, financeInvestmentMoves, financeAssets, financeLiabilities, financeGoalLinks, financeGoalContributions } from "@/db/schema";
import { uid, todayISO } from "@/lib/utils";
import { scanScheduledEvents } from "@/features/automations/scheduler";
import { recordActivity } from "@/lib/activity";
import { recordWheelScoreChanges } from "@/features/wheel/actions";
import { toCents, invoiceMonthForPurchase, addMonthsKey } from "./utils";
import { accountSchema, categorySchema, txSchema, transferSchema, payableSchema, receivableSchema, cardSchema, purchaseSchema, budgetSchema, investmentSchema, moveSchema, assetSchema, liabilitySchema } from "./schemas";

export type ActionResult = { ok:true }|{ok:false;error:string};
function rev(){ 
  for (const p of ["/finance","/finance/transactions","/finance/accounts","/finance/cards","/finance/budgets","/finance/investments","/finance/reports","/finance/payables","/dashboard","/goals","/calendar","/wheel"]) revalidatePath(p);
  void recordWheelScoreChanges();
}

export async function createAccountAction(fd: FormData): Promise<ActionResult> {
  const p = accountSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now=new Date().toISOString();
  db.insert(financeAccounts).values({ id:uid(), name:p.data.name, institution:p.data.institution||null, type:p.data.type, initialBalanceCents:toCents(p.data.initialBalance), openedAt:p.data.openedAt||null, color:p.data.color, icon:p.data.icon, notes:p.data.notes||null, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function updateAccountAction(fd: FormData): Promise<ActionResult> {
  const id=String(fd.get("id")??""); const p = accountSchema.safeParse(Object.fromEntries(fd));
  if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  if(!id) return {ok:false,error:"Dados inválidos."};
  db.update(financeAccounts).set({ name:p.data.name, institution:p.data.institution||null, type:p.data.type, initialBalanceCents:toCents(p.data.initialBalance), openedAt:p.data.openedAt||null, color:p.data.color, icon:p.data.icon, notes:p.data.notes||null, updatedAt:new Date().toISOString() }).where(eq(financeAccounts.id,id)).run();
  rev(); return {ok:true};
}
export async function archiveAccountAction(id:string): Promise<ActionResult> { db.update(financeAccounts).set({ archivedAt:new Date().toISOString() }).where(eq(financeAccounts.id,id)).run(); rev(); return {ok:true}; }

export async function createFinanceCategoryAction(fd: FormData): Promise<ActionResult> {
  const p = categorySchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  db.insert(financeCategories).values({ id:uid(), name:p.data.name, kind:p.data.kind, color:p.data.color, icon:p.data.icon, createdAt:new Date().toISOString() }).run();
  rev(); return {ok:true};
}
export async function deleteFinanceCategoryAction(id:string): Promise<ActionResult>{ db.delete(financeCategories).where(eq(financeCategories.id,id)).run(); rev(); return {ok:true}; }

export async function createTransactionAction(fd: FormData): Promise<ActionResult> {
  const p = txSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now=new Date().toISOString();
  db.insert(financeTransactions).values({ id:uid(), type:p.data.type, description:p.data.description, amountCents:toCents(p.data.amount), date:p.data.date, accountId:p.data.accountId||null, categoryId:p.data.categoryId||null, source:p.data.source||null, paymentMethod:p.data.paymentMethod||null, notes:p.data.notes||null, status:"paid", paidAt:p.data.date, createdAt:now, updatedAt:now }).run();
  recordActivity({ type: p.data.type==="income" ? "finance.income" : "finance.expense", title: p.data.description, entityType:"transaction", href:"/finance/transactions" });
  try { scanScheduledEvents(); } catch { /* noop */ }
  rev(); return {ok:true};
}
export async function deleteTransactionAction(id:string): Promise<ActionResult>{ db.delete(financeTransactions).where(eq(financeTransactions.id,id)).run(); rev(); return {ok:true}; }

export async function createTransferAction(fd: FormData): Promise<ActionResult> {
  const p = transferSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  if (p.data.fromAccountId===p.data.toAccountId) return {ok:false,error:"Selecione contas diferentes."};
  const now=new Date().toISOString();
  db.insert(financeTransactions).values({ id:uid(), type:"transfer", description:p.data.description||"Transferência", amountCents:toCents(p.data.amount), date:p.data.date, accountId:p.data.fromAccountId, toAccountId:p.data.toAccountId, notes:p.data.notes||null, status:"paid", paidAt:p.data.date, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}

export async function createPayableAction(fd: FormData): Promise<ActionResult> {
  const p = payableSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now=new Date().toISOString();
  db.insert(financePayables).values({ id:uid(), description:p.data.description, amountCents:toCents(p.data.amount), dueDate:p.data.dueDate, categoryId:p.data.categoryId||null, accountId:p.data.accountId||null, recurrence:p.data.recurrence, notes:p.data.notes||null, status:"pending", paidCents:0, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function markPayablePaidAction(fd: FormData): Promise<ActionResult> {
  const id=String(fd.get("id")??""); const amount = toCents(String(fd.get("amount") ?? "0"));
  const item = db.select().from(financePayables).where(eq(financePayables.id,id)).get(); if(!item) return {ok:false,error:"Conta não encontrada."};
  const paidCents = Math.min(item.amountCents, item.paidCents + (amount>0?amount:(item.amountCents-item.paidCents)));
  const status = paidCents >= item.amountCents ? "paid" : "partial";
  const now = new Date().toISOString();
  db.update(financePayables).set({ paidCents, status, paidAt: status==="paid"?todayISO():item.paidAt, updatedAt:now }).where(eq(financePayables.id,id)).run();
  // generate expense transaction for the payment amount
  const payAmount = amount>0?amount:(item.amountCents-item.paidCents);
  if (payAmount>0) db.insert(financeTransactions).values({ id:uid(), type:"expense", description:`Pagamento: ${item.description}`, amountCents:payAmount, date:todayISO(), accountId:item.accountId, categoryId:item.categoryId, status:"paid", paidAt:todayISO(), relatedId:item.id, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function deletePayableAction(id:string): Promise<ActionResult>{ db.delete(financePayables).where(eq(financePayables.id,id)).run(); rev(); return {ok:true}; }

export async function createReceivableAction(fd: FormData): Promise<ActionResult> {
  const p = receivableSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now=new Date().toISOString();
  db.insert(financeReceivables).values({ id:uid(), description:p.data.description, amountCents:toCents(p.data.amount), dueDate:p.data.dueDate, source:p.data.source||null, accountId:p.data.accountId||null, notes:p.data.notes||null, status:"pending", receivedCents:0, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function markReceivableReceivedAction(fd: FormData): Promise<ActionResult> {
  const id=String(fd.get("id")??""); const amount = toCents(String(fd.get("amount") ?? "0"));
  const item = db.select().from(financeReceivables).where(eq(financeReceivables.id,id)).get(); if(!item) return {ok:false,error:"Conta não encontrada."};
  const receivedCents = Math.min(item.amountCents, item.receivedCents + (amount>0?amount:(item.amountCents-item.receivedCents)));
  const status = receivedCents >= item.amountCents ? "received" : "partial";
  const now = new Date().toISOString();
  db.update(financeReceivables).set({ receivedCents, status, receivedAt: status==="received"?todayISO():item.receivedAt, updatedAt:now }).where(eq(financeReceivables.id,id)).run();
  const recAmount = amount>0?amount:(item.amountCents-item.receivedCents);
  if (recAmount>0) db.insert(financeTransactions).values({ id:uid(), type:"income", description:`Recebimento: ${item.description}`, amountCents:recAmount, date:todayISO(), accountId:item.accountId, source:item.source||null, status:"paid", paidAt:todayISO(), relatedId:item.id, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function deleteReceivableAction(id:string): Promise<ActionResult>{ db.delete(financeReceivables).where(eq(financeReceivables.id,id)).run(); rev(); return {ok:true}; }

export async function createCardAction(fd: FormData): Promise<ActionResult> {
  const p = cardSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now=new Date().toISOString();
  db.insert(financeCreditCards).values({ id:uid(), name:p.data.name, institution:p.data.institution||null, brand:p.data.brand||null, limitCents:toCents(p.data.limit), closingDay:p.data.closingDay, dueDay:p.data.dueDay, accountId:p.data.accountId||null, color:p.data.color, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function deleteCardAction(id:string): Promise<ActionResult>{ db.delete(financeCreditCards).where(eq(financeCreditCards.id,id)).run(); rev(); return {ok:true}; }

export async function createCardPurchaseAction(fd: FormData): Promise<ActionResult> {
  const p = purchaseSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const card = db.select().from(financeCreditCards).where(eq(financeCreditCards.id,p.data.cardId)).get(); if(!card) return {ok:false,error:"Cartão não encontrado."};
  const total = toCents(p.data.amount);
  const base = Math.floor(total / p.data.installments);
  let remainder = total - base * p.data.installments;
  const now = new Date().toISOString();
  const purchaseId = uid();
  db.insert(financeCardPurchases).values({ id:purchaseId, cardId:p.data.cardId, description:p.data.description, totalCents:total, purchaseDate:p.data.purchaseDate, categoryId:p.data.categoryId||null, installments:p.data.installments, notes:p.data.notes||null, createdAt:now }).run();
  const firstMonth = invoiceMonthForPurchase(p.data.purchaseDate, card.closingDay);
  for (let i=0;i<p.data.installments;i++) {
    const amountCents = base + (remainder>0?1:0); if(remainder>0) remainder--;
    db.insert(financeCardCharges).values({ id:uid(), cardId:p.data.cardId, purchaseId, invoiceMonth:addMonthsKey(firstMonth,i), installmentNumber:i+1, amountCents, paidCents:0, status:"open" }).run();
  }
  rev(); return {ok:true};
}

export async function payCardInvoiceAction(fd: FormData): Promise<ActionResult> {
  const cardId=String(fd.get("cardId")??""); const month=String(fd.get("month")??"");
  const amount = toCents(String(fd.get("amount") ?? "0"));
  const card = db.select().from(financeCreditCards).where(eq(financeCreditCards.id,cardId)).get(); if(!card) return {ok:false,error:"Cartão não encontrado."};
  const charges = db.select().from(financeCardCharges).where(and(eq(financeCardCharges.cardId,cardId), eq(financeCardCharges.invoiceMonth,month))).all();
  const openTotal = charges.reduce((a,c)=>a+(c.amountCents-c.paidCents),0);
  let remaining = amount>0?Math.min(amount, openTotal):openTotal;
  if (remaining<=0) return {ok:false,error:"Nada a pagar nesta fatura."};
  for (const c of charges) {
    if (remaining<=0) break;
    const due = c.amountCents - c.paidCents; if (due<=0) continue;
    const pay = Math.min(due, remaining);
    const newPaid = c.paidCents + pay;
    db.update(financeCardCharges).set({ paidCents:newPaid, status: newPaid>=c.amountCents?"paid":"partial" }).where(eq(financeCardCharges.id,c.id)).run();
    remaining -= pay;
  }
  const paidAmount = (amount>0?Math.min(amount, openTotal):openTotal);
  const now=new Date().toISOString();
  db.insert(financeTransactions).values({ id:uid(), type:"card_payment", description:`Pagamento fatura ${card.name} ${month}`, amountCents:paidAmount, date:todayISO(), accountId:card.accountId, creditCardId:cardId, invoiceMonth:month, status:"paid", paidAt:todayISO(), createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}

export async function createBudgetAction(fd: FormData): Promise<ActionResult> {
  const p = budgetSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now=new Date().toISOString();
  db.insert(financeBudgets).values({ id:uid(), month:p.data.month, categoryId:p.data.categoryId||null, plannedCents:toCents(p.data.planned), createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function deleteBudgetAction(id:string): Promise<ActionResult>{ db.delete(financeBudgets).where(eq(financeBudgets.id,id)).run(); rev(); return {ok:true}; }

export async function createInvestmentAction(fd: FormData): Promise<ActionResult> {
  const p = investmentSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const now=new Date().toISOString();
  db.insert(financeInvestments).values({ id:uid(), name:p.data.name, type:p.data.type, institution:p.data.institution||null, quantity:Math.round(p.data.quantity*100), avgPriceCents:toCents(p.data.avgPrice), investedCents:toCents(p.data.invested), currentCents:toCents(p.data.current), appliedAt:p.data.appliedAt||null, notes:p.data.notes||null, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function addInvestmentMoveAction(fd: FormData): Promise<ActionResult> {
  const p = moveSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."};
  const inv = db.select().from(financeInvestments).where(eq(financeInvestments.id,p.data.investmentId)).get(); if(!inv) return {ok:false,error:"Investimento não encontrado."};
  const amount = toCents(p.data.amount); const now=new Date().toISOString();
  db.insert(financeInvestmentMoves).values({ id:uid(), investmentId:p.data.investmentId, kind:p.data.kind, amountCents:amount, date:p.data.date, notes:p.data.notes||null, createdAt:now }).run();
  let invested = inv.investedCents; let current = inv.currentCents;
  if (p.data.kind==="aporte") { invested += amount; current += amount; }
  if (p.data.kind==="resgate") { invested = Math.max(0, invested-amount); current = Math.max(0, current-amount); }
  if (p.data.kind==="rendimento") { current += amount; }
  db.update(financeInvestments).set({ investedCents:invested, currentCents:current, updatedAt:now }).where(eq(financeInvestments.id,inv.id)).run();
  rev(); return {ok:true};
}
export async function deleteInvestmentAction(id:string): Promise<ActionResult>{ db.delete(financeInvestments).where(eq(financeInvestments.id,id)).run(); rev(); return {ok:true}; }

export async function createAssetAction(fd: FormData): Promise<ActionResult>{ const p=assetSchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."}; db.insert(financeAssets).values({ id:uid(), name:p.data.name, type:p.data.type, valueCents:toCents(p.data.value), notes:p.data.notes||null, updatedAt:new Date().toISOString() }).run(); rev(); return {ok:true}; }
export async function deleteAssetAction(id:string): Promise<ActionResult>{ db.delete(financeAssets).where(eq(financeAssets.id,id)).run(); rev(); return {ok:true}; }
export async function createLiabilityAction(fd: FormData): Promise<ActionResult>{ const p=liabilitySchema.safeParse(Object.fromEntries(fd)); if(!p.success) return {ok:false,error:p.error.issues[0]?.message ?? "Dados inválidos."}; db.insert(financeLiabilities).values({ id:uid(), name:p.data.name, type:p.data.type, balanceCents:toCents(p.data.balance), notes:p.data.notes||null, updatedAt:new Date().toISOString() }).run(); rev(); return {ok:true}; }
export async function deleteLiabilityAction(id:string): Promise<ActionResult>{ db.delete(financeLiabilities).where(eq(financeLiabilities.id,id)).run(); rev(); return {ok:true}; }

export async function upsertGoalLinkAction(fd: FormData): Promise<ActionResult> {
  const goalId = String(fd.get("goalId")??""); const accountId = String(fd.get("accountId")??""); const target = toCents(String(fd.get("target") ?? "0")); const saved = toCents(String(fd.get("saved") ?? "0"));
  if(!goalId) return {ok:false,error:"Meta inválida."};
  const existing = db.select().from(financeGoalLinks).where(eq(financeGoalLinks.goalId, goalId)).get();
  const now = new Date().toISOString();
  if (existing) db.update(financeGoalLinks).set({ accountId:accountId||null, targetCents:target, savedCents:saved, updatedAt:now }).where(eq(financeGoalLinks.id, existing.id)).run();
  else db.insert(financeGoalLinks).values({ id:uid(), goalId, accountId:accountId||null, targetCents:target, savedCents:saved, createdAt:now, updatedAt:now }).run();
  rev(); return {ok:true};
}
export async function addGoalContributionAction(fd: FormData): Promise<ActionResult> {
  const linkId = String(fd.get("linkId")??""); const amount = toCents(String(fd.get("amount") ?? "0")); const date = String(fd.get("date") ?? todayISO()); const note = String(fd.get("note") ?? "");
  const link = db.select().from(financeGoalLinks).where(eq(financeGoalLinks.id, linkId)).get(); if(!link) return {ok:false,error:"Vínculo não encontrado."};
  if(amount<=0) return {ok:false,error:"Informe um valor."};
  const now=new Date().toISOString();
  db.insert(financeGoalContributions).values({ id:uid(), linkId, amountCents:amount, date, note:note||null, createdAt:now }).run();
  db.update(financeGoalLinks).set({ savedCents: link.savedCents + amount, updatedAt: now }).where(eq(financeGoalLinks.id, linkId)).run();
  rev(); return {ok:true};
}
