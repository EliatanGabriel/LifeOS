import { db } from "@/db";
import { automations } from "@/db/schema";
import { uid } from "@/lib/utils";

type Seed = {
  name: string;
  description: string;
  event: string;
  actionType: string;
  conditions?: Record<string, unknown>;
  actionConfig?: Record<string, unknown>;
};

/** Automações padrão (regras locais) — criadas uma vez, podem ser editadas/desativadas. */
const DEFAULT_AUTOMATIONS: Seed[] = [
  {
    name: "Lembrete de tarefa próxima do vencimento",
    description: "Quando uma tarefa estiver próxima do vencimento, gera uma notificação.",
    event: "task.due_soon",
    actionType: "notify",
    conditions: { daysBefore: 1 },
    actionConfig: { category: "task_due", title: "Tarefa próxima do vencimento: {title}", body: "{body}" },
  },
  {
    name: "Tarefa atrasada notifica",
    description: "Quando uma tarefa atrasa, gera uma notificação.",
    event: "task.overdue",
    actionType: "notify",
    actionConfig: { category: "task_overdue", title: "Tarefa atrasada: {title}", body: "{body}" },
  },
  {
    name: "Destacar tarefa atrasada",
    description: "Quando uma tarefa atrasar, destaca no dashboard.",
    event: "task.overdue",
    actionType: "highlight",
    actionConfig: { title: "Tarefa atrasada: {title}", body: "{body}" },
  },
  {
    name: "Meta atingida registra conquista",
    description: "Quando uma meta atinge 100%, registra uma conquista.",
    event: "goal.completed",
    actionType: "record_achievement",
    actionConfig: { icon: "Trophy", title: "Meta concluída: {title}", body: "Parabéns! Você atingiu sua meta." },
  },
  {
    name: "Hábito concluído atualiza estatísticas",
    description: "Quando um hábito é concluído, atualiza suas estatísticas.",
    event: "habit.completed",
    actionType: "update_stats",
  },
  {
    name: "Hábito pendente notifica",
    description: "Quando há um hábito pendente hoje, gera uma notificação.",
    event: "habit.pending",
    actionType: "notify",
    actionConfig: { category: "habit_pending", title: "Hábito pendente: {title}", body: "{body}" },
  },
  {
    name: "Conta a pagar próxima do vencimento",
    description: "Quando uma conta está próxima do vencimento, gera uma notificação.",
    event: "payable.due_soon",
    actionType: "notify",
    conditions: { daysBefore: 3 },
    actionConfig: { category: "payable_due", title: "Conta a pagar: {title}", body: "{body}" },
  },
  {
    name: "Fatura de cartão a vencer",
    description: "Quando uma fatura de cartão está próxima do vencimento, gera uma notificação.",
    event: "card.invoice_due",
    actionType: "notify",
    actionConfig: { category: "card_invoice", title: "{title}", body: "{body}" },
  },
  {
    name: "Alerta de orçamento (80%)",
    description: "Quando um orçamento atinge 80%, emite um alerta.",
    event: "budget.threshold",
    actionType: "notify",
    conditions: { thresholdPercent: 80 },
    actionConfig: { category: "budget_alert", title: "Orçamento em {percent}%", body: "{body}" },
  },
  {
    name: "Compromisso próximo",
    description: "Quando um compromisso está próximo, gera uma notificação.",
    event: "event.upcoming",
    actionType: "notify",
    actionConfig: { category: "event_upcoming", title: "Compromisso: {title}", body: "{body}" },
  },
  {
    name: "Projeto com prazo próximo",
    description: "Quando um projeto tem prazo próximo, gera uma notificação.",
    event: "project.due_soon",
    actionType: "notify",
    actionConfig: { category: "project_due", title: "Projeto com prazo próximo: {title}", body: "{body}" },
  },
  {
    name: "Projeto concluído registra conclusão",
    description: "Quando um projeto é concluído, registra sua conclusão.",
    event: "project.completed",
    actionType: "record_achievement",
    actionConfig: { icon: "FolderKanban", title: "Projeto concluído: {title}", body: "Projeto finalizado." },
  },
  {
    name: "Revisão semanal ao fim da semana",
    description: "Quando uma semana termina, disponibiliza a revisão semanal.",
    event: "week.end",
    actionType: "create_review",
    actionConfig: { title: "Revisão semanal disponível", body: "Uma semana terminou. Faça sua revisão." },
  },
];

export function ensureDefaultAutomations(): void {
  try {
    const count = db.select().from(automations).all().length;
    if (count > 0) return;
    const now = new Date().toISOString();
    for (const a of DEFAULT_AUTOMATIONS) {
      db.insert(automations).values({
        id: uid(), name: a.name, description: a.description, enabled: true,
        triggerType: "event", event: a.event,
        conditions: a.conditions ? JSON.stringify(a.conditions) : null,
        actionType: a.actionType, actionConfig: a.actionConfig ? JSON.stringify(a.actionConfig) : null,
        lastRunAt: null, runCount: 0, createdAt: now, updatedAt: now,
      }).run();
    }
  } catch { /* noop */ }
}
