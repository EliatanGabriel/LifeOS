/* Eventos e gatilhos suportados pelas automações locais. */

export const AUTOMATION_EVENTS = [
  // eventos de domínio
  "task.due_soon",
  "task.overdue",
  "task.completed",
  "goal.completed",
  "habit.completed",
  "habit.pending",
  "payable.due_soon",
  "card.invoice_due",
  "budget.threshold",
  "project.completed",
  "project.due_soon",
  "event.upcoming",
  // agendamentos
  "schedule.daily",
  "schedule.weekly",
  "week.end",
  // lembretes
  "reminder.due",
] as const;

export type AutomationEvent = (typeof AUTOMATION_EVENTS)[number];

export const AUTOMATION_EVENT_LABEL: Record<string, string> = {
  "task.due_soon": "Tarefa próxima do vencimento",
  "task.overdue": "Tarefa atrasada",
  "task.completed": "Tarefa concluída",
  "goal.completed": "Meta atingiu 100%",
  "habit.completed": "Hábito concluído",
  "habit.pending": "Hábito pendente hoje",
  "payable.due_soon": "Conta a pagar próxima do vencimento",
  "card.invoice_due": "Fatura de cartão a vencer",
  "budget.threshold": "Orçamento atingiu limite",
  "project.completed": "Projeto concluído",
  "project.due_soon": "Projeto com prazo próximo",
  "event.upcoming": "Compromisso próximo",
  "schedule.daily": "Todo dia (agendamento)",
  "schedule.weekly": "Toda semana (agendamento)",
  "week.end": "Fim de semana (revisão semanal)",
  "reminder.due": "Lembrete vencido",
};

export const AUTOMATION_ACTIONS = [
  "notify",
  "create_reminder",
  "record_achievement",
  "highlight",
  "update_stats",
  "create_task",
  "create_review",
] as const;

export type AutomationAction = (typeof AUTOMATION_ACTIONS)[number];

export const AUTOMATION_ACTION_LABEL: Record<string, string> = {
  notify: "Gerar notificação",
  create_reminder: "Criar lembrete",
  record_achievement: "Registrar conquista",
  highlight: "Destacar no dashboard",
  update_stats: "Atualizar estatísticas",
  create_task: "Criar tarefa",
  create_review: "Criar revisão semanal",
};

/** payload passado para os gatilhos */
export type EventPayload = {
  // referência da entidade
  sourceType?: string;
  sourceId?: string;
  title?: string;
  href?: string;
  // dados específicos
  date?: string; // YYYY-MM-DD relevante (dueDate etc.)
  daysUntil?: number;
  amountCents?: number;
  plannedCents?: number;
  percent?: number;
  categoryId?: string | null;
  categoryName?: string | null;
  month?: string; // YYYY-MM
  status?: string;
  [key: string]: unknown;
};

export type AutomationConditions = {
  daysBefore?: number; // para due_soon
  thresholdPercent?: number; // para budget.threshold
  priority?: string; // filtrar por prioridade
  categoryId?: string | null;
  [key: string]: unknown;
};
