import Link from "next/link";
import { CheckSquare, CalendarDays, Target, Wallet, Repeat, NotebookPen, Inbox } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ensureDefaultAreasAction } from "@/features/areas/actions";
import { getDashboardData, getDashboardLayout } from "@/features/dashboard/queries";
import { getPreferences } from "@/features/settings/prefs";
import { DashboardWidgets } from "@/features/dashboard/components/dashboard-widgets";
import { ensureDefaultAutomations } from "@/features/automations/seed";
import { scanScheduledEvents } from "@/features/automations/scheduler";

function getGreeting() { const hour = new Date().getHours(); if (hour < 12) return "Bom dia"; if (hour < 18) return "Boa tarde"; return "Boa noite"; }
function formatLongDate() { return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()); }

const QUICK_ACCESS = [
  { label: "Tarefas", href: "/tasks", icon: CheckSquare },
  { label: "Calendário", href: "/calendar", icon: CalendarDays },
  { label: "Metas", href: "/goals", icon: Target },
  { label: "Finanças", href: "/finance", icon: Wallet },
  { label: "Hábitos", href: "/habits", icon: Repeat },
  { label: "Notas", href: "/notes", icon: NotebookPen },
  { label: "Inbox", href: "/inbox", icon: Inbox },
] as const;

export default async function DashboardPage() {
  await ensureDefaultAreasAction();
  ensureDefaultAutomations();
  // dispara verificação de automações temporais (sem cron externo); não bloqueia render
  try { scanScheduledEvents(); } catch { /* noop */ }

  const [data, layout] = await Promise.all([getDashboardData(), getDashboardLayout()]);
  const prefs = getPreferences();
  const userName = (prefs.displayName && prefs.displayName.trim()) || "você";

  const pending = data.summary.pending;
  const orientation =
    pending === 0
      ? "Tudo em dia por aqui. Aproveite para revisar metas e planejar a semana."
      : `Você tem ${pending} tarefa(s) pendente(s)${data.summary.overdue > 0 ? `, ${data.summary.overdue} atrasada(s)` : ""}. Comece pelo que é mais importante.`;

  return (
    <div className="dark dashboard-premium min-h-full space-y-6 bg-background text-foreground">
      <header className="flex flex-col gap-4 rounded-xl border border-border/60 bg-card px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{getGreeting()}, {userName}.</h1>
            <p className="text-sm capitalize text-muted-foreground">{formatLongDate()}</p>
            <p className="max-w-2xl text-sm text-muted-foreground">{orientation}</p>
          </div>
        </div>
        {/* acesso rápido às principais funcionalidades */}
        <nav aria-label="Acesso rápido" className="flex flex-wrap items-center gap-2">
          {QUICK_ACCESS.map((q) => {
            const Icon = q.icon;
            return (
              <Link key={q.href} href={q.href} className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Icon className="size-4" />{q.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <DashboardWidgets data={data} initialLayout={layout} />
    </div>
  );
}
