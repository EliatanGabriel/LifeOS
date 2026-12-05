export const NOTIFICATION_CATEGORIES = [
  "task_due",
  "task_overdue",
  "event_upcoming",
  "payable_due",
  "card_invoice",
  "goal_achieved",
  "habit_pending",
  "project_due",
  "budget_alert",
  "backup",
  "automation",
  "reminder",
  "achievement",
  "system",
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_CATEGORY_LABEL: Record<string, string> = {
  task_due: "Tarefas próximas do vencimento",
  task_overdue: "Tarefas atrasadas",
  event_upcoming: "Compromissos próximos",
  payable_due: "Contas a pagar",
  card_invoice: "Faturas de cartão",
  goal_achieved: "Metas alcançadas",
  habit_pending: "Hábitos pendentes",
  project_due: "Projetos com prazo próximo",
  budget_alert: "Alertas de orçamento",
  backup: "Backup",
  automation: "Automações",
  reminder: "Lembretes",
  achievement: "Conquistas",
  system: "Sistema",
};

export type NotificationInput = {
  category: NotificationCategory | string;
  title: string;
  body?: string | null;
  href?: string | null;
  sourceType?: string | null;
  sourceId?: string | null;
  dedupKey?: string | null;
};
