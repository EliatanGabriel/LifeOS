import {
  LayoutDashboard,
  Inbox,
  CheckSquare,
  CalendarDays,
  FolderKanban,
  Target,
  Repeat,
  Wallet,
  NotebookPen,
  Brain,
  BookHeart,
  FileText,
  Link2,
  Search,
  InboxIcon,
  Layers,
  Tags,
  ListChecks,
  CalendarRange,
  Radar,
  Settings,
  Bell,
  BellRing,
  Zap,
  Sparkles,
  BarChart3,
  BookOpen,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  hint?: string;
};

export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Notificações", href: "/notifications", icon: Bell },
  { label: "Lembretes", href: "/reminders", icon: BellRing },
  { label: "Inbox", href: "/inbox", icon: Inbox },
  { label: "Tarefas", href: "/tasks", icon: CheckSquare },
  { label: "Calendário", href: "/calendar", icon: CalendarDays },
  { label: "Projetos", href: "/projects", icon: FolderKanban },
  { label: "Metas", href: "/goals", icon: Target },
  { label: "Hábitos", href: "/habits", icon: Repeat },
  { label: "Rotinas", href: "/routines", icon: ListChecks },
  { label: "Finanças", href: "/finance", icon: Wallet },
  { label: "Notas", href: "/notes", icon: NotebookPen },
  { label: "Base de Conhecimento", href: "/knowledge", icon: Brain },
  { label: "Inbox de conhecimento", href: "/knowledge-inbox", icon: InboxIcon },
  { label: "Diário", href: "/journal", icon: BookHeart },
  { label: "Documentos", href: "/documents", icon: FileText },
  { label: "Links", href: "/links", icon: Link2 },
  { label: "Busca", href: "/search", icon: Search },
  { label: "Áreas da vida", href: "/areas", icon: Layers },
  { label: "Planejamento", href: "/planning", icon: CalendarRange },
  { label: "Roda da Vida", href: "/wheel", icon: Radar },
  { label: "Categorias", href: "/categories", icon: Tags },
  { label: "Insights", href: "/insights", icon: Sparkles },
  { label: "Estatísticas", href: "/reports", icon: BarChart3 },
  { label: "Automações", href: "/automations", icon: Zap },
  { label: "Revisão semanal", href: "/reviews", icon: BookOpen },
];

export const bottomNavItems: NavItem[] = [
  { label: "Configurações", href: "/settings", icon: Settings },
];
