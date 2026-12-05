import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { areas } from "./areas";
import { goals } from "./goals";

export const financeAccounts = sqliteTable("finance_accounts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  institution: text("institution"),
  type: text("type", { enum: ["checking","savings","wallet","digital","cash","investment","other"] }).notNull().default("checking"),
  initialBalanceCents: integer("initial_balance_cents").notNull().default(0),
  openedAt: text("opened_at"),
  color: text("color").notNull().default("#64748b"),
  icon: text("icon").notNull().default("Wallet"),
  notes: text("notes"),
  archivedAt: text("archived_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeCategories = sqliteTable("finance_categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["income","expense","both"] }).notNull().default("both"),
  color: text("color").notNull().default("#64748b"),
  icon: text("icon").notNull().default("Tag"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const financeTransactions = sqliteTable("finance_transactions", {
  id: text("id").primaryKey(),
  type: text("type", { enum: ["income","expense","transfer","card_payment"] }).notNull(),
  description: text("description").notNull(),
  amountCents: integer("amount_cents").notNull(),
  date: text("date").notNull(), // competence/date
  accountId: text("account_id").references(() => financeAccounts.id, { onDelete: "set null" }),
  toAccountId: text("to_account_id").references(() => financeAccounts.id, { onDelete: "set null" }),
  categoryId: text("category_id").references(() => financeCategories.id, { onDelete: "set null" }),
  source: text("source"),
  paymentMethod: text("payment_method"),
  notes: text("notes"),
  recurrence: text("recurrence", { enum: ["none","monthly","weekly","yearly"] }).notNull().default("none"),
  status: text("status", { enum: ["paid","pending","cancelled"] }).notNull().default("paid"),
  dueDate: text("due_date"),
  paidAt: text("paid_at"),
  relatedId: text("related_id"), // link transfer pair / payable / receivable / card payment
  creditCardId: text("credit_card_id"),
  invoiceMonth: text("invoice_month"), // YYYY-MM
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financePayables = sqliteTable("finance_payables", {
  id: text("id").primaryKey(),
  description: text("description").notNull(),
  amountCents: integer("amount_cents").notNull(),
  dueDate: text("due_date").notNull(),
  categoryId: text("category_id").references(() => financeCategories.id, { onDelete: "set null" }),
  accountId: text("account_id").references(() => financeAccounts.id, { onDelete: "set null" }),
  recurrence: text("recurrence", { enum: ["none","monthly","weekly","yearly"] }).notNull().default("none"),
  status: text("status", { enum: ["pending","paid","partial","cancelled"] }).notNull().default("pending"),
  paidCents: integer("paid_cents").notNull().default(0),
  paidAt: text("paid_at"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeReceivables = sqliteTable("finance_receivables", {
  id: text("id").primaryKey(),
  description: text("description").notNull(),
  amountCents: integer("amount_cents").notNull(),
  dueDate: text("due_date").notNull(),
  source: text("source"),
  accountId: text("account_id").references(() => financeAccounts.id, { onDelete: "set null" }),
  status: text("status", { enum: ["pending","received","partial","cancelled"] }).notNull().default("pending"),
  receivedCents: integer("received_cents").notNull().default(0),
  receivedAt: text("received_at"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeCreditCards = sqliteTable("finance_credit_cards", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  institution: text("institution"),
  brand: text("brand"),
  limitCents: integer("limit_cents").notNull().default(0),
  closingDay: integer("closing_day").notNull().default(1),
  dueDay: integer("due_day").notNull().default(10),
  accountId: text("account_id").references(() => financeAccounts.id, { onDelete: "set null" }),
  color: text("color").notNull().default("#64748b"),
  archivedAt: text("archived_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeCardPurchases = sqliteTable("finance_card_purchases", {
  id: text("id").primaryKey(),
  cardId: text("card_id").notNull().references(() => financeCreditCards.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  totalCents: integer("total_cents").notNull(),
  purchaseDate: text("purchase_date").notNull(),
  categoryId: text("category_id").references(() => financeCategories.id, { onDelete: "set null" }),
  installments: integer("installments").notNull().default(1),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const financeCardCharges = sqliteTable("finance_card_charges", {
  id: text("id").primaryKey(),
  cardId: text("card_id").notNull().references(() => financeCreditCards.id, { onDelete: "cascade" }),
  purchaseId: text("purchase_id").notNull().references(() => financeCardPurchases.id, { onDelete: "cascade" }),
  invoiceMonth: text("invoice_month").notNull(), // YYYY-MM
  installmentNumber: integer("installment_number").notNull().default(1),
  amountCents: integer("amount_cents").notNull(),
  paidCents: integer("paid_cents").notNull().default(0),
  status: text("status", { enum: ["open","paid","partial"] }).notNull().default("open"),
});

export const financeBudgets = sqliteTable("finance_budgets", {
  id: text("id").primaryKey(),
  month: text("month").notNull(), // YYYY-MM
  categoryId: text("category_id").references(() => financeCategories.id, { onDelete: "cascade" }),
  plannedCents: integer("planned_cents").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeRecurring = sqliteTable("finance_recurring", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["income","expense"] }).notNull(),
  description: text("description").notNull(),
  amountCents: integer("amount_cents").notNull(),
  categoryId: text("category_id").references(() => financeCategories.id, { onDelete: "set null" }),
  accountId: text("account_id").references(() => financeAccounts.id, { onDelete: "set null" }),
  frequency: text("frequency", { enum: ["monthly","weekly","yearly"] }).notNull().default("monthly"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  nextDate: text("next_date").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const financeInvestments = sqliteTable("finance_investments", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type", { enum: ["fixed","tesouro","cdb","lci_lca","fund","stock","fii","etf","crypto","other"] }).notNull().default("other"),
  institution: text("institution"),
  quantity: integer("quantity_cents").notNull().default(0), // store scaled? use cents as quantity*100 for simplicity
  avgPriceCents: integer("avg_price_cents").notNull().default(0),
  investedCents: integer("invested_cents").notNull().default(0),
  currentCents: integer("current_cents").notNull().default(0),
  appliedAt: text("applied_at"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeInvestmentMoves = sqliteTable("finance_investment_moves", {
  id: text("id").primaryKey(),
  investmentId: text("investment_id").notNull().references(() => financeInvestments.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["aporte","resgate","rendimento"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  date: text("date").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const financeAssets = sqliteTable("finance_assets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type", { enum: ["cash","investment","property","other"] }).notNull().default("other"),
  valueCents: integer("value_cents").notNull().default(0),
  notes: text("notes"),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeLiabilities = sqliteTable("finance_liabilities", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type", { enum: ["loan","financing","debt","installment","other"] }).notNull().default("other"),
  balanceCents: integer("balance_cents").notNull().default(0),
  notes: text("notes"),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeGoalLinks = sqliteTable("finance_goal_links", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
  accountId: text("account_id").references(() => financeAccounts.id, { onDelete: "set null" }),
  targetCents: integer("target_cents").notNull().default(0),
  savedCents: integer("saved_cents").notNull().default(0),
  areaId: text("area_id").references(() => areas.id, { onDelete: "set null" }),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const financeGoalContributions = sqliteTable("finance_goal_contributions", {
  id: text("id").primaryKey(),
  linkId: text("link_id").notNull().references(() => financeGoalLinks.id, { onDelete: "cascade" }),
  amountCents: integer("amount_cents").notNull(),
  date: text("date").notNull(),
  note: text("note"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
