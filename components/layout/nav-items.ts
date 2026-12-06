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
  BarChart3,
  BookOpen,
  Sun,
  Timer,
  Clock,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  hint?: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export const navSections: NavSection[] = [
  {
    title: "Visão geral",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Meu Dia", href: "/my-day", icon: Sun },
      { label: "Áreas da vida", href: "/areas", icon: Layers },
      { label: "Roda da Vida", href: "/wheel", icon: Radar },
      { label: "Estatísticas", href: "/reports", icon: BarChart3 },
    ],
  },
  {
    title: "Execução",
    items: [
      { label: "Inbox", href: "/inbox", icon: Inbox },
      { label: "Tarefas", href: "/tasks", icon: CheckSquare },
      { label: "Calendário", href: "/calendar", icon: CalendarDays },
      { label: "Planejamento", href: "/planning", icon: CalendarRange },
      { label: "Projetos", href: "/projects", icon: FolderKanban },
    ],
  },
  {
    title: "Metas e rotinas",
    items: [
      { label: "Metas", href: "/goals", icon: Target },
      { label: "Hábitos", href: "/habits", icon: Repeat },
      { label: "Rotinas", href: "/routines", icon: ListChecks },
      { label: "Revisão semanal", href: "/reviews", icon: BookOpen },
      { label: "Modo Foco", href: "/focus", icon: Timer },
      { label: "Linha do tempo", href: "/timeline", icon: Clock },
      { label: "Evolução pessoal", href: "/growth", icon: TrendingUp },
    ],
  },
  {
    title: "Finanças",
    items: [
      { label: "Finanças", href: "/finance", icon: Wallet },
    ],
  },
  {
    title: "Conhecimento",
    items: [
      { label: "Busca", href: "/search", icon: Search },
      { label: "Notas", href: "/notes", icon: NotebookPen },
      { label: "Diário", href: "/journal", icon: BookHeart },
      { label: "Base de Conhecimento", href: "/knowledge", icon: Brain },
      { label: "Inbox de conhecimento", href: "/knowledge-inbox", icon: InboxIcon },
      { label: "Documentos", href: "/documents", icon: FileText },
      { label: "Links", href: "/links", icon: Link2 },
      { label: "Categorias", href: "/categories", icon: Tags },
    ],
  },
  {
    title: "Notificações e automação",
    items: [
      { label: "Notificações", href: "/notifications", icon: Bell },
      { label: "Lembretes", href: "/reminders", icon: BellRing },
      { label: "Automações", href: "/automations", icon: Zap },
    ],
  },
];

export const navItems: NavItem[] = navSections.flatMap((section) => section.items);

export const bottomNavItems: NavItem[] = [
  { label: "Configurações", href: "/settings", icon: Settings },
];
