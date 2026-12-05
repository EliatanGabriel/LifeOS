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
  Layers,
  BookOpen,
  Tags,
  Settings,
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
  { label: "Inbox", href: "/inbox", icon: Inbox },
  { label: "Tarefas", href: "/tasks", icon: CheckSquare },
  { label: "Calendário", href: "/calendar", icon: CalendarDays },
  { label: "Projetos", href: "/projects", icon: FolderKanban },
  { label: "Metas", href: "/goals", icon: Target },
  { label: "Hábitos", href: "/habits", icon: Repeat },
  { label: "Finanças", href: "/finance", icon: Wallet },
  { label: "Notas", href: "/notes", icon: NotebookPen },
  { label: "Áreas da vida", href: "/areas", icon: Layers },
  { label: "Revisões", href: "/reviews", icon: BookOpen },
  { label: "Categorias", href: "/categories", icon: Tags },
];

export const bottomNavItems: NavItem[] = [
  { label: "Configurações", href: "/settings", icon: Settings },
];
