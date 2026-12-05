import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, CheckSquare, Clock, AlertCircle, FolderKanban, Target, TrendingUp, Repeat,
  CalendarDays, Wallet, PiggyBank, LineChart, History, ListChecks, Layers, Radar, Brain, NotebookPen,
  Inbox, Bell, Sparkles, Link2, BookHeart, BookOpen, Award,
} from "lucide-react";

export type WidgetArea =
  | "produtividade" | "tarefas" | "projetos" | "metas" | "habitos" | "rotinas"
  | "calendario" | "financas" | "investimentos" | "patrimonio" | "notas" | "conhecimento" | "geral";

export type WidgetSize = "sm" | "md" | "lg" | "full";

export type WidgetDef = { title: string; description: string; icon: LucideIcon; defaultSize: WidgetSize; area: WidgetArea };

export const WIDGET_REGISTRY: Record<string, WidgetDef> = {
  overview: { title: "Indicadores gerais", description: "Resumo consolidado de todas as áreas.", icon: LayoutDashboard, defaultSize: "full", area: "geral" },
  "tasks-completed": { title: "Tarefas concluídas", description: "Concluídas no período.", icon: CheckSquare, defaultSize: "sm", area: "tarefas" },
  "tasks-pending": { title: "Tarefas pendentes", description: "Pendentes e atrasadas.", icon: Clock, defaultSize: "sm", area: "tarefas" },
  "today-tasks": { title: "Tarefas de hoje", description: "Foco no que importa agora.", icon: CheckSquare, defaultSize: "lg", area: "tarefas" },
  "projects-active": { title: "Projetos em andamento", description: "Projetos ativos.", icon: FolderKanban, defaultSize: "sm", area: "projetos" },
  "goals-active": { title: "Metas em andamento", description: "Progresso das metas principais.", icon: Target, defaultSize: "md", area: "metas" },
  "goals-progress": { title: "Progresso das metas", description: "Média e lista.", icon: TrendingUp, defaultSize: "md", area: "metas" },
  "habits-today": { title: "Hábitos de hoje", description: "Consistência diária.", icon: Repeat, defaultSize: "md", area: "habitos" },
  "habits-consistency": { title: "Consistência dos hábitos", description: "Taxa de consistência.", icon: Repeat, defaultSize: "sm", area: "habitos" },
  routines: { title: "Rotinas", description: "Suas rotinas pessoais.", icon: ListChecks, defaultSize: "md", area: "rotinas" },
  "upcoming-events": { title: "Compromissos próximos", description: "Próximos eventos do calendário.", icon: CalendarDays, defaultSize: "md", area: "calendario" },
  "finance-summary": { title: "Receitas e despesas", description: "Movimentação do mês.", icon: Wallet, defaultSize: "sm", area: "financas" },
  "net-worth": { title: "Patrimônio líquido", description: "Patrimônio total.", icon: PiggyBank, defaultSize: "sm", area: "patrimonio" },
  "finance-evolution": { title: "Evolução financeira", description: "Patrimônio mês a mês.", icon: LineChart, defaultSize: "lg", area: "financas" },
  investments: { title: "Investimentos", description: "Total investido e valor atual.", icon: TrendingUp, defaultSize: "sm", area: "investimentos" },
  "recent-activity": { title: "Atividades recentes", description: "O que aconteceu no sistema.", icon: History, defaultSize: "md", area: "geral" },
  areas: { title: "Áreas da vida", description: "Pilares pessoais.", icon: Layers, defaultSize: "md", area: "geral" },
  wheel: { title: "Roda da Vida", description: "Última avaliação.", icon: Radar, defaultSize: "md", area: "geral" },
  knowledge: { title: "Conhecimento", description: "Base de conhecimento.", icon: Brain, defaultSize: "lg", area: "conhecimento" },
  notes: { title: "Notas", description: "Notas recentes.", icon: NotebookPen, defaultSize: "md", area: "notas" },
  inbox: { title: "Inbox", description: "Capturas pendentes.", icon: Inbox, defaultSize: "sm", area: "geral" },
  notifications: { title: "Notificações", description: "Não lidas.", icon: Bell, defaultSize: "sm", area: "geral" },
  insights: { title: "Insights", description: "Sugestões baseadas nos seus dados.", icon: Sparkles, defaultSize: "md", area: "geral" },
  "quick-links": { title: "Próximos passos", description: "Atalhos rápidos.", icon: Link2, defaultSize: "md", area: "geral" },
  "weekly-review": { title: "Revisão semanal", description: "Acesso rápido à revisão.", icon: BookOpen, defaultSize: "sm", area: "produtividade" },
  achievements: { title: "Conquistas", description: "Metas e projetos concluídos.", icon: Award, defaultSize: "md", area: "metas" },
  journal: { title: "Diário", description: "Entradas recentes.", icon: BookHeart, defaultSize: "sm", area: "notas" },
};

export type WidgetInstance = { id: string; hidden?: boolean; size?: WidgetSize };

export const DEFAULT_LAYOUT: WidgetInstance[] = [
  { id: "overview", size: "full" },
  { id: "tasks-completed", size: "sm" },
  { id: "tasks-pending", size: "sm" },
  { id: "projects-active", size: "sm" },
  { id: "net-worth", size: "sm" },
  { id: "today-tasks", size: "lg" },
  { id: "goals-progress", size: "md" },
  { id: "finance-summary", size: "sm" },
  { id: "habits-today", size: "md" },
  { id: "upcoming-events", size: "md" },
  { id: "finance-evolution", size: "lg" },
  { id: "recent-activity", size: "md" },
  { id: "insights", size: "md" },
  { id: "habits-consistency", size: "sm" },
  { id: "investments", size: "sm" },
  { id: "routines", size: "md" },
  { id: "areas", size: "md" },
  { id: "wheel", size: "md" },
  { id: "knowledge", size: "lg" },
  { id: "notes", size: "md" },
  { id: "weekly-review", size: "sm" },
  { id: "quick-links", size: "md" },
];

export const SIZE_LABEL: Record<WidgetSize, string> = { sm: "P", md: "M", lg: "G", full: "Total" };
