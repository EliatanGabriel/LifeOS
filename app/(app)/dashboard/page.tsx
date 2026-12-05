import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  Target,
  Wallet,
  TrendingUp,
  Clock,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getTaskSummary, getTodayTasks, getUpcomingTasks } from "@/features/tasks/queries";
import { getProjects } from "@/features/projects/queries";
import { getInboxItems } from "@/features/inbox/queries";
import { TaskListCompact } from "@/features/tasks/components/task-list";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function formatLongDate() {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export default async function DashboardPage() {
  const [summary, todayTasks, upcoming, projects, inbox] = await Promise.all([
    getTaskSummary(),
    getTodayTasks(),
    getUpcomingTasks(),
    getProjects(),
    getInboxItems(),
  ]);
  const activeProjects = projects.filter((p) => p.status === "active").length;
  const inboxCount = inbox.filter((i) => i.status === "inbox").length;
  const greeting = getGreeting();
  const dateLabel = formatLongDate();
  const completion = summary.total === 0 ? 0 : Math.round((summary.done / summary.total) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}.`}
        description={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
        action={
          <Link href="/tasks" className={buttonVariants()}>
            Ver tarefas
            <ArrowRight className="size-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Tarefas pendentes</p>
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <CheckSquare className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{summary.pending}</p>
            <p className="mt-1 text-xs text-muted-foreground">{summary.today} para hoje</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Concluídas</p>
              <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{summary.done}</p>
            <p className="mt-1 text-xs text-muted-foreground">{completion}% do total concluído</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Atrasadas</p>
              <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                <Clock className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{summary.overdue}</p>
            <p className="mt-1 text-xs text-muted-foreground">Precisam de atenção</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Projetos ativos</p>
              <div className="rounded-lg bg-sky-500/10 p-2 text-sky-600 dark:text-sky-400">
                <FolderKanban className="size-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{activeProjects}</p>
            <p className="mt-1 text-xs text-muted-foreground">{inboxCount} item(ns) na inbox</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base">Tarefas de hoje</CardTitle>
              <CardDescription>O que precisa da sua atenção hoje.</CardDescription>
            </div>
            <Link href="/tasks" className={buttonVariants({ variant: "ghost", size: "sm", className: "text-muted-foreground" })}>
              Abrir
            </Link>
          </CardHeader>
          <CardContent>
            {todayTasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="Nada para hoje"
                description="Você não tem tarefas com vencimento hoje. Use a página de tarefas para planejar seu dia."
                action={
                  <Link href="/tasks" className={buttonVariants({ size: "sm", variant: "outline" })}>
                    Criar tarefa
                  </Link>
                }
              />
            ) : (
              <TaskListCompact tasks={todayTasks} />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="text-base">Próximas tarefas</CardTitle>
                <CardDescription>O que vem pela frente.</CardDescription>
              </div>
              <CalendarDays className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Nenhuma tarefa futura agendada.
                </div>
              ) : (
                <ul className="space-y-2">
                  {upcoming.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                      <span className="min-w-0 truncate text-sm">{t.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{t.dueDate?.slice(8,10)}/{t.dueDate?.slice(5,7)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="text-base">Metas & finanças</CardTitle>
                <CardDescription>Visão geral será conectada aos módulos.</CardDescription>
              </div>
              <div className="flex gap-2 text-muted-foreground">
                <Target className="size-4" />
                <Wallet className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                  <span className="text-muted-foreground">Metas ativas</span>
                  <span className="font-medium">—</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                  <span className="text-muted-foreground">Saldo do mês</span>
                  <span className="font-medium">—</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Estes indicadores serão preenchidos quando os módulos de Metas e Finanças forem implementados.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
