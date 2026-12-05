import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  tasks, projects, financePayables, financeCreditCards, financeCardCharges, financeBudgets, financeTransactions,
  calendarEvents, habits, habitLogs, reminders, notifications,
} from "@/db/schema";
import { todayISO } from "@/lib/utils";
import { appTimezone } from "@/features/settings/prefs";
import { addDaysISO, monthKeyISO, startOfMonthISO, endOfMonthISO, daysBetween, appTodayISO } from "@/lib/time";
import { emitEvent } from "./engine";
import { isScheduled, isDoneOnDate } from "@/features/habits/utils";
import { uid } from "@/lib/utils";

/**
 * Avalia gatilhos baseados em tempo e estado do sistema, emitindo eventos.
 * Sem cron externo: chamado sob demanda (dashboard/notificações/API).
 * A deduplicação em `automation_runs` + `notifications.dedup_key` evita duplicatas.
 */
export function scanScheduledEvents(): { events: number } {
  const today = appTodayISO(appTimezone());
  let count = 0;

  /* ---- Tarefas ---- */
  const openTasks = db.select().from(tasks).where(and(isNull(tasks.deletedAt), ne(tasks.status, "done"))).all();

  // tarefas atrasadas
  for (const t of openTasks) {
    if (t.dueDate && t.dueDate < today) {
      emitEvent("task.overdue", {
        sourceType: "task", sourceId: t.id, title: t.title, href: `/tasks/${t.id}`,
        date: t.dueDate, daysUntil: daysBetween(t.dueDate, today), priority: t.priority, categoryId: t.categoryId,
        body: `Tarefa atrasada desde ${t.dueDate}.`, dedupKey: `task.overdue:${t.id}:${t.dueDate}`,
      });
      count++;
    }
  }

  // tarefas próximas do vencimento (até 7 dias)
  for (const t of openTasks) {
    if (t.dueDate && t.dueDate >= today) {
      const daysUntil = daysBetween(today, t.dueDate);
      if (daysUntil <= 7) {
        emitEvent("task.due_soon", {
          sourceType: "task", sourceId: t.id, title: t.title, href: `/tasks/${t.id}`,
          date: t.dueDate, daysUntil, priority: t.priority, categoryId: t.categoryId,
          body: daysUntil === 0 ? "Vence hoje." : `Vence em ${daysUntil} dia(s).`, dedupKey: `task.due_soon:${t.id}:${t.dueDate}:${daysUntil}`,
        });
        count++;
      }
    }
  }

  /* ---- Compromissos próximos ---- */
  const events = db.select().from(calendarEvents).all();
  for (const e of events) {
    if (e.date >= today) {
      const daysUntil = daysBetween(today, e.date);
      if (daysUntil <= 1) {
        emitEvent("event.upcoming", {
          sourceType: "event", sourceId: e.id, title: e.title, href: `/calendar`,
          date: e.date, daysUntil, body: daysUntil === 0 ? "Acontece hoje." : "Acontece amanhã.",
          dedupKey: `event.upcoming:${e.id}:${e.date}`,
        });
        count++;
      }
    }
  }

  /* ---- Projetos com prazo próximo ---- */
  const openProjects = db.select().from(projects).where(eq(projects.status, "active")).all();
  for (const p of openProjects) {
    if (p.dueDate && p.dueDate >= today) {
      const daysUntil = daysBetween(today, p.dueDate);
      if (daysUntil <= 7) {
        emitEvent("project.due_soon", {
          sourceType: "project", sourceId: p.id, title: p.name, href: `/projects/${p.id}`,
          date: p.dueDate, daysUntil, body: `Prazo em ${daysUntil} dia(s).`, dedupKey: `project.due_soon:${p.id}:${p.dueDate}`,
        });
        count++;
      }
    }
  }

  /* ---- Contas a pagar ---- */
  const payables = db.select().from(financePayables).all();
  for (const p of payables) {
    if (p.status === "pending" || p.status === "partial") {
      const daysUntil = daysBetween(today, p.dueDate);
      if (daysUntil <= 3) {
        emitEvent("payable.due_soon", {
          sourceType: "payable", sourceId: p.id, title: p.description, href: `/finance`,
          date: p.dueDate, daysUntil, amountCents: p.amountCents - p.paidCents,
          body: daysUntil < 0 ? "Conta atrasada." : daysUntil === 0 ? "Vence hoje." : `Vence em ${daysUntil} dia(s).`,
          dedupKey: `payable.due_soon:${p.id}:${p.dueDate}:${daysUntil}`,
        });
        count++;
      }
    }
  }

  /* ---- Faturas de cartão ---- */
  const cards = db.select().from(financeCreditCards).all();
  const month = monthKeyISO(today);
  for (const card of cards) {
    if (card.archivedAt) continue;
    // fatura do mês corrente com valor em aberto
    const charges = db.select().from(financeCardCharges).where(eq(financeCardCharges.cardId, card.id)).all();
    const openForMonth = charges.filter((c) => c.invoiceMonth === month && c.status !== "paid").reduce((a, c) => a + (c.amountCents - c.paidCents), 0);
    if (openForMonth <= 0) continue;
    // dia de vencimento neste mês
    const [y, m] = month.split("-").map(Number);
    const dueDate = `${month}-${String(Math.min(card.dueDay, 28)).padStart(2, "0")}`;
    const daysUntil = daysBetween(today, dueDate);
    if (daysUntil <= 3 && daysUntil >= -1) {
      emitEvent("card.invoice_due", {
        sourceType: "card", sourceId: card.id, title: `Fatura ${card.name}`, href: `/finance`,
        date: dueDate, daysUntil, amountCents: openForMonth, month,
        body: daysUntil === 0 ? "Fatura vence hoje." : `Fatura vence em ${daysUntil} dia(s).`, dedupKey: `card.invoice_due:${card.id}:${month}`,
      });
      count++;
    }
    void y; void m;
  }

  /* ---- Orçamentos (threshold) ---- */
  const monthStart = startOfMonthISO(month);
  const monthEnd = endOfMonthISO(month);
  const budgets = db.select().from(financeBudgets).where(eq(financeBudgets.month, month)).all();
  const monthTxs = db.select().from(financeTransactions)
    .where(and(sql`${financeTransactions.date} >= ${monthStart}`, sql`${financeTransactions.date} <= ${monthEnd}`)).all();
  for (const b of budgets) {
    if (b.plannedCents <= 0) continue;
    const spent = monthTxs
      .filter((t) => t.type === "expense" && t.status === "paid" && (t.categoryId ?? null) === (b.categoryId ?? null))
      .reduce((a, t) => a + t.amountCents, 0);
    const percent = Math.round((spent / b.plannedCents) * 100);
    if (percent >= 1) {
      emitEvent("budget.threshold", {
        sourceType: "budget", sourceId: b.id, title: "Orçamento", href: `/finance`,
        categoryId: b.categoryId, month, percent, amountCents: spent, plannedCents: b.plannedCents,
        body: `${percent}% do orçamento usado.`, dedupKey: `budget.threshold:${b.id}:${month}:${Math.min(percent, 1000)}`,
      });
      count++;
    }
  }

  /* ---- Hábitos pendentes hoje ---- */
  const activeHabits = db.select().from(habits).where(eq(habits.status, "active")).all();
  const todayLogs = db.select().from(habitLogs).where(eq(habitLogs.date, today)).all();
  for (const h of activeHabits) {
    if (!isScheduled(h, today)) continue;
    if (h.frequencyType === "times_per_week" || h.frequencyType === "times_per_month") continue;
    if (isDoneOnDate(h, todayLogs, today)) continue;
    emitEvent("habit.pending", {
      sourceType: "habit", sourceId: h.id, title: h.name, href: `/habits`,
      date: today, body: "Hábito pendente hoje.", dedupKey: `habit.pending:${h.id}:${today}`,
    });
    count++;
  }

  /* ---- Lembretes vencidos ---- */
  count += fireReminders();

  /* ---- Agendamentos ---- */
  emitEvent("schedule.daily", { sourceType: "system", sourceId: today, date: today, title: "Verificação diária", dedupKey: `schedule.daily:${today}` });
  count++;

  // fim de semana / revisão semanal
  const weekStart = addDaysISO(today, -((new Date(today + "T00:00:00").getDay() + 6) % 7));
  emitEvent("week.end", { sourceType: "system", sourceId: weekStart, date: today, title: "Revisão semanal", href: "/reviews", body: "Uma semana terminou. Disponível sua revisão semanal.", dedupKey: `week.end:${weekStart}` });
  count++;
  emitEvent("schedule.weekly", { sourceType: "system", sourceId: weekStart, date: today, title: "Agendamento semanal", dedupKey: `schedule.weekly:${weekStart}` });
  count++;

  return { events: count };
}

/** dispara lembretes vencidos → notificação + marca como disparado */
export function fireReminders(): number {
  const now = new Date().toISOString();
  const due = db.select().from(reminders).where(and(eq(reminders.status, "pending"), sql`${reminders.remindAt} <= ${now}`)).all();
  let n = 0;
  for (const r of due) {
    db.insert(notifications).values({
      id: uid(), category: "reminder", title: r.title, body: r.note, href: r.href,
      sourceType: r.sourceType ?? "reminder", sourceId: r.sourceId ?? r.id,
      dedupKey: `reminder:${r.id}`, readAt: null, createdAt: new Date().toISOString(),
    }).onConflictDoNothing({ target: notifications.dedupKey }).run();
    db.update(reminders).set({ status: "fired", notifiedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }).where(eq(reminders.id, r.id)).run();
    n++;
  }
  return n;
}
