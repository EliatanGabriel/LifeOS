import { and, eq, gte, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { tasks, projects, habits, habitLogs, goals, financeTransactions, financeBudgets, financeCategories, knowledgePages } from "@/db/schema";
import { todayISO } from "@/lib/utils";
import { addDaysISO, monthKeyISO, startOfMonthISO, endOfMonthISO, daysBetween, prevMonthKey } from "@/lib/time";
import { consistencyLastNDays } from "@/features/habits/utils";
import type { Insight, InsightProvider } from "./types";

/* helpers de agregação */
function countTasksCompletedBetween(start: string, end: string): number {
  return Number(db.select({ c: sql<number>`count(*)` }).from(tasks)
    .where(and(isNull(tasks.deletedAt), eq(tasks.status, "done"), sql`date(${tasks.completedAt}) >= ${start}`, sql`date(${tasks.completedAt}) <= ${end}`)).get()?.c ?? 0);
}

function sumExpenseBetween(start: string, end: string, categoryId?: string | null): number {
  const conds = [eq(financeTransactions.type, "expense"), eq(financeTransactions.status, "paid"), sql`${financeTransactions.date} >= ${start}`, sql`${financeTransactions.date} <= ${end}`];
  if (categoryId) conds.push(eq(financeTransactions.categoryId, categoryId));
  return Number(db.select({ s: sql<number>`coalesce(sum(${financeTransactions.amountCents}),0)` }).from(financeTransactions).where(and(...conds)).get()?.s ?? 0);
}

/* ------------------------------------------------------------------ */

export const localInsightProvider: InsightProvider = {
  id: "local",
  name: "Regras locais (sem IA externa)",
  async generate(): Promise<Insight[]> {
    const insights: Insight[] = [];
    const today = todayISO();
    const month = monthKeyISO(today);
    const prevMonth = prevMonthKey(month);
    const monthStart = startOfMonthISO(month);
    const monthEnd = endOfMonthISO(month);
    const prevStart = startOfMonthISO(prevMonth);
    const prevEnd = endOfMonthISO(prevMonth);

    /* 1) Acumulando tarefas atrasadas */
    const overdue = db.select().from(tasks).where(and(isNull(tasks.deletedAt), ne(tasks.status, "done"), sql`${tasks.dueDate} is not null`, sql`${tasks.dueDate} < ${today}`)).all();
    if (overdue.length >= 3) {
      insights.push({
        id: `overdue-tasks:${today}`,
        category: "productivity", severity: overdue.length >= 5 ? "critical" : "warning",
        title: "Você está acumulando tarefas atrasadas",
        description: `Há ${overdue.length} tarefas em atraso agora.`,
        source: "Tabela tasks (due_date < hoje e status != done).",
        suggestion: "Revise sua lista e replaneje ou conclua as tarefas mais antigas primeiro.",
        href: "/tasks", confidence: "high",
      });
    }

    /* 2) Consistência de hábitos melhorou este mês */
    const activeHabits = db.select().from(habits).where(eq(habits.status, "active")).all();
    if (activeHabits.length > 0) {
      const allLogs = db.select().from(habitLogs).all();
      // janelas equivalentes: primeira metade vs segunda metade do mês, ou mês atual vs anterior
      const cur = activeHabits.map((h) => consistencyLastNDays(h, allLogs, 30)).filter((x) => Number.isFinite(x));
      const curAvg = cur.length ? cur.reduce((a, b) => a + b, 0) / cur.length : 0;
      // consistência nos 30 dias anteriores (shift 30)
      const shifted = activeHabits.map((h) => {
        const logsShift = allLogs.filter((l) => l.date <= addDaysISO(today, -30));
        return consistencyLastNDays(h, logsShift, 30);
      }).filter((x) => Number.isFinite(x));
      const prevAvg = shifted.length ? shifted.reduce((a, b) => a + b, 0) / shifted.length : 0;
      // exige dados suficientes
      const logsLast30 = allLogs.filter((l) => l.done && l.date >= addDaysISO(today, -30)).length;
      const logsPrev30 = allLogs.filter((l) => l.done && l.date >= addDaysISO(today, -60) && l.date < addDaysISO(today, -30)).length;
      if (logsLast30 >= 3 && logsPrev30 >= 3) {
        if (curAvg >= prevAvg + 5) {
          insights.push({
            id: `habits-improved:${month}`,
            category: "habits", severity: "positive",
            title: "Sua consistência nos hábitos melhorou",
            description: `Média de consistência (30 dias) subiu de ${Math.round(prevAvg)}% para ${Math.round(curAvg)}%.`,
            source: "Tabela habit_logs comparando os últimos 30 dias com os 30 dias anteriores.",
            suggestion: "Continue mantendo a rotina atual.", href: "/habits", confidence: "medium",
          });
        } else if (curAvg <= prevAvg - 5) {
          insights.push({
            id: `habits-declined:${month}`,
            category: "habits", severity: "warning",
            title: "Sua consistência nos hábitos caiu",
            description: `Média de consistência (30 dias) caiu de ${Math.round(prevAvg)}% para ${Math.round(curAvg)}%.`,
            source: "Tabela habit_logs comparando os últimos 30 dias com os 30 dias anteriores.",
            suggestion: "Revise quais hábitos ficaram para trás e reduza a meta temporariamente.", href: "/habits", confidence: "medium",
          });
        }
      }

      /* 5) Boa sequência de estudos */
      const studyHabits = activeHabits.filter((h) => /estud|study|leitura|read|aprender|learn/i.test(h.name));
      for (const h of studyHabits) {
        const logs = allLogs.filter((l) => l.habitId === h.id);
        // streak atual
        const { calcStreaks } = await import("@/features/habits/utils");
        const streaks = calcStreaks(h, logs);
        const current = streaks.current ?? 0;
        if (current >= 3) {
          insights.push({
            id: `study-streak:${h.id}:${current}`,
            category: "habits", severity: "positive",
            title: "Você está mantendo uma boa sequência",
            description: `Hábito "${h.name}" com sequência atual de ${current} dia(s).`,
            source: "Tabela habit_logs (sequência consecutiva).", href: "/habits", confidence: "high",
          });
        }
      }
    }

    /* 3) Gastando mais em determinada categoria */
    const catExpenseCur = db.select({ categoryId: financeTransactions.categoryId, s: sql<number>`sum(${financeTransactions.amountCents})` }).from(financeTransactions)
      .where(and(eq(financeTransactions.type, "expense"), eq(financeTransactions.status, "paid"), sql`${financeTransactions.date} >= ${monthStart}`, sql`${financeTransactions.date} <= ${monthEnd}`))
      .groupBy(financeTransactions.categoryId).all();
    const catNames = new Map(db.select().from(financeCategories).all().map((c) => [c.id, c.name]));
    for (const row of catExpenseCur) {
      const cur = Number(row.s ?? 0);
      const prev = sumExpenseBetween(prevStart, prevEnd, row.categoryId);
      const name = row.categoryId ? (catNames.get(row.categoryId) ?? "Categoria") : "Sem categoria";
      if (cur > 0 && prev > 0 && cur >= prev * 1.2 && cur - prev >= 5000) {
        insights.push({
          id: `spend-up:${row.categoryId ?? "none"}:${month}`,
          category: "finance", severity: "warning",
          title: `Você está gastando mais em ${name}`,
          description: `${name}: este mês ${formatBRL(cur)} vs ${formatBRL(prev)} no mês anterior (+${Math.round(((cur - prev) / prev) * 100)}%).`,
          source: "Tabela finance_transactions (despesas pagas) comparando mês atual e anterior por categoria.",
          suggestion: "Verifique se esse aumento é esperado e ajuste o orçamento se necessário.", href: "/finance", confidence: "high",
        });
      }
    }

    /* 4) Meta próxima do prazo com pouco progresso */
    const activeGoals = db.select().from(goals).where(eq(goals.status, "active")).all();
    for (const g of activeGoals) {
      if (!g.targetDate) continue;
      const daysLeft = daysBetween(today, g.targetDate);
      if (daysLeft >= 0 && daysLeft <= 14 && g.progressPercent < 70) {
        insights.push({
          id: `goal-deadline:${g.id}:${g.targetDate}`,
          category: "goals", severity: daysLeft <= 3 ? "critical" : "warning",
          title: `Meta "${g.title}" está próxima do prazo`,
          description: `Restam ${daysLeft} dia(s) e o progresso é ${g.progressPercent}%.`,
          source: "Tabela goals (target_date e progress_percent).",
          suggestion: "Priorize ações para acelerar ou replaneje o prazo.", href: `/goals/${g.id}`, confidence: "high",
        });
      }
    }

    /* 6) Projetos sem movimentação recente */
    const activeProjects = db.select().from(projects).where(eq(projects.status, "active")).all();
    for (const p of activeProjects) {
      const lastActivity = p.updatedAt;
      const daysSince = daysBetween(lastActivity.slice(0, 10), today);
      // projeto sem tarefas recentes concluídas
      const recentTasks = Number(db.select({ c: sql<number>`count(*)` }).from(tasks)
        .where(and(eq(tasks.projectId, p.id), sql`${tasks.updatedAt} >= ${addDaysISO(today, -14)}`)).get()?.c ?? 0);
      if (daysSince >= 14 && recentTasks === 0) {
        insights.push({
          id: `project-stale:${p.id}`,
          category: "projects", severity: "warning",
          title: `Projeto "${p.name}" sem movimentação recente`,
          description: `Sem atualizações há ${daysSince} dia(s) e nenhuma tarefa alterada nas últimas 2 semanas.`,
          source: "Tabelas projects e tasks.", suggestion: "Revise se o projeto segue ativo ou retome as tarefas.",
          href: `/projects/${p.id}`, confidence: "medium",
        });
      }
    }

    /* 7) Gastos próximos do limite mensal */
    const budgets = db.select().from(financeBudgets).where(eq(financeBudgets.month, month)).all();
    const monthTxs = db.select().from(financeTransactions).where(and(eq(financeTransactions.type, "expense"), eq(financeTransactions.status, "paid"), sql`${financeTransactions.date} >= ${monthStart}`, sql`${financeTransactions.date} <= ${monthEnd}`)).all();
    let totalPlanned = 0; let totalSpent = 0;
    for (const b of budgets) {
      totalPlanned += b.plannedCents;
      totalSpent += monthTxs.filter((t) => (t.categoryId ?? null) === (b.categoryId ?? null)).reduce((a, t) => a + t.amountCents, 0);
    }
    if (totalPlanned > 0) {
      const percent = Math.round((totalSpent / totalPlanned) * 100);
      if (percent >= 80) {
        insights.push({
          id: `budget-near-limit:${month}`,
          category: "finance", severity: percent >= 100 ? "critical" : "warning",
          title: percent >= 100 ? "Você ultrapassou o orçamento mensal" : "Seus gastos estão próximos do limite mensal",
          description: `${percent}% do orçamento planejado usado (${formatBRL(totalSpent)} de ${formatBRL(totalPlanned)}).`,
          source: "Tabelas finance_budgets e finance_transactions no mês atual.",
          suggestion: "Reduza gastos não essenciais ou ajuste o orçamento.", href: "/finance", confidence: "high",
        });
      }
    }

    /* Produtividade: tendência de conclusão */
    const completedThisMonth = countTasksCompletedBetween(monthStart, monthEnd);
    const completedPrevMonth = countTasksCompletedBetween(prevStart, prevEnd);
    if (completedThisMonth + completedPrevMonth >= 5 && completedPrevMonth > 0 && completedThisMonth >= completedPrevMonth * 1.2) {
      insights.push({
        id: `productivity-up:${month}`,
        category: "productivity", severity: "positive",
        title: "Sua produtividade aumentou este mês",
        description: `${completedThisMonth} tarefas concluídas este mês vs ${completedPrevMonth} no mês anterior.`,
        source: "Tabela tasks (completed_at) comparando mês atual e anterior.", href: "/reports", confidence: "high",
      });
    }

    /* Conhecimento: páginas criadas */
    const knowledgeCount = Number(db.select({ c: sql<number>`count(*)` }).from(knowledgePages).get()?.c ?? 0);
    void knowledgeCount;

    return insights;
  },
};

function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}
