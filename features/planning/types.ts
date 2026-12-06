// Tipos compartilhados do módulo Planejamento.
// Listas estruturadas são serializadas como JSON em colunas de texto
// (evita novas tabelas e preserva compatibilidade com dados legados).

export const PERIODS = ["weekly", "monthly", "annual"] as const;
export type PlanningPeriod = (typeof PERIODS)[number];

export const PERIOD_LABELS: Record<PlanningPeriod, string> = {
  weekly: "Semanal",
  monthly: "Mensal",
  annual: "Anual",
};

/** Item de lista de prioridades, com integração opcional com Tarefas/Metas/Projetos. */
export type PriorityItem = {
  id: string;
  text: string;
  done: boolean;
  /** Tarefa existente vinculada (módulo Tarefas) */
  taskId?: string | null;
  /** Meta existente vinculada (módulo Metas) */
  goalId?: string | null;
  /** Projeto existente vinculado (módulo Projetos) */
  projectId?: string | null;
};

export const OBJECTIVE_CATEGORIES = ["personal", "professional", "financial", "academic", "other"] as const;
export type ObjectiveCategory = (typeof OBJECTIVE_CATEGORIES)[number];

export const OBJECTIVE_CATEGORY_LABELS: Record<ObjectiveCategory, string> = {
  personal: "Pessoal",
  professional: "Profissional",
  financial: "Financeiro",
  academic: "Acadêmico",
  other: "Outros",
};

/** Grande objetivo do ano. */
export type ObjectiveItem = {
  id: string;
  text: string;
  done: boolean;
  category: ObjectiveCategory;
  /** Meta existente vinculada (módulo Metas) */
  goalId?: string | null;
  note?: string | null;
};

/** Marco do ano. */
export type MilestoneItem = {
  id: string;
  title: string;
  /** Data relevante (YYYY-MM-DD) */
  date?: string | null;
  done: boolean;
  note?: string | null;
};

/** Opções para vinculação a registros reais de outros módulos. */
export type TaskOption = {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  priority: string;
  goalId: string | null;
  projectId: string | null;
};

export type GoalOption = {
  id: string;
  title: string;
  status: string;
  horizon: string;
  progressPercent: number;
  targetDate: string | null;
};

export type ProjectOption = {
  id: string;
  name: string;
  status: string;
  dueDate: string | null;
  goalId: string | null;
};

export type CalendarEventLite = {
  id: string;
  title: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  categoryName: string | null;
};

export type PeriodContextData = {
  events: CalendarEventLite[];
  tasksInPeriod: TaskOption[];
  tasksPending: number;
  tasksDone: number;
  tasksOverdue: number;
  habitsActive: number;
  habitLogsDone: number;
  finance: { incomeCents: number; expenseCents: number; resultCents: number } | null;
};

/** Planejamento semanal normalizado para a UI. */
export type WeeklyPlanView = {
  id: string | null;
  weekStart: string;
  mainObjective: string;
  desiredResult: string;
  goalsText: string;
  goalIds: string[];
  projectIds: string[];
  priorities: PriorityItem[];
  wins: string;
  pending: string;
  lessons: string;
  reviewReflection: string;
  nextWeekContinue: string;
  nextWeekReorganize: string;
  nextWeekPriorities: string;
  createdAt: string | null;
  updatedAt: string | null;
};

/** Planejamento mensal normalizado para a UI. */
export type MonthlyPlanView = {
  id: string | null;
  month: string;
  objectives: string;
  goalIds: string[];
  priorities: PriorityItem[];
  wins: string;
  review: string;
  whatWorked: string;
  whatToImprove: string;
  createdAt: string | null;
  updatedAt: string | null;
};

/** Planejamento anual normalizado para a UI. */
export type AnnualPlanView = {
  id: string | null;
  year: number;
  vision: string;
  whatToBuild: string;
  keyResult: string;
  objectives: ObjectiveItem[];
  milestones: MilestoneItem[];
  wins: string;
  difficulties: string;
  lessons: string;
  review: string;
  /** Texto legado preservado (antiga coluna `priorities`), somente leitura. */
  legacyPriorities: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type HistoryEntry = {
  key: string;
  label: string;
  rangeLabel: string | null;
  hasPlan: boolean;
  isCurrent: boolean;
  preview: string | null;
  updatedAt: string | null;
};
