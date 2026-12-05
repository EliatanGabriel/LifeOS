import Link from "next/link";
import { ArrowRight, CalendarDays, CheckSquare, FolderKanban, TrendingUp, Clock, Repeat } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getTaskSummary, getTodayTasks } from "@/features/tasks/queries";
import { getProjects } from "@/features/projects/queries";
import { getInboxItems } from "@/features/inbox/queries";
import { getGoals } from "@/features/goals/queries";
import { getHabitDashboard } from "@/features/habits/queries";
import { getRoutines } from "@/features/routines/queries";
import { getAreas } from "@/features/areas/queries";
import { ensureDefaultAreasAction } from "@/features/areas/actions";
import { getLatestWheel } from "@/features/planning/queries";
import { getKnowledgeDashboard } from "@/features/knowledge/queries";
import { KnowledgeWidgets } from "@/features/dashboard/components/knowledge-widgets";
import { TaskListCompact } from "@/features/tasks/components/task-list";

function getGreeting() { const hour = new Date().getHours(); if (hour < 12) return "Bom dia"; if (hour < 18) return "Boa tarde"; return "Boa noite"; }
function formatLongDate() { return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()); }

export default async function DashboardPage() {
  await ensureDefaultAreasAction();
  const [summary, todayTasks, projects, inbox, goals, habitsDash, routines, areas, latestWheel, knowledge] = await Promise.all([
    getTaskSummary(), getTodayTasks(), getProjects(), getInboxItems(), getGoals(), getHabitDashboard(), getRoutines(), getAreas(), getLatestWheel(), getKnowledgeDashboard(),
  ]);
  const activeProjects = projects.filter((p) => p.status === "active").length;
  const inboxCount = inbox.filter((i) => i.status === "inbox").length;
  const activeGoals = goals.filter((g) => g.goal.status === "active");
  const goalsAvg = activeGoals.length ? Math.round(activeGoals.reduce((a, g) => a + g.goal.progressPercent, 0) / activeGoals.length) : 0;
  const greeting = getGreeting();
  const dateLabel = formatLongDate();
  const completion = summary.total === 0 ? 0 : Math.round((summary.done / summary.total) * 100);

  return (
    <div className="space-y-8">
      <PageHeader title={`${greeting}.`} description={`Hoje é ${dateLabel}. Aqui está o panorama do seu dia.`}
        action={<Link href="/tasks" className={buttonVariants()}><CheckSquare className="size-4" />Ver tarefas</Link>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">Tarefas pendentes</p><div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400"><Clock className="size-4" /></div></div><p className="mt-3 text-3xl font-semibold tracking-tight">{summary.pending}</p><p className="mt-1 text-xs text-muted-foreground">{summary.overdue > 0 ? `${summary.overdue} atrasada(s)` : "Nenhuma atrasada"}</p></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">Concluídas</p><div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400"><TrendingUp className="size-4" /></div></div><p className="mt-3 text-3xl font-semibold tracking-tight">{summary.done}</p><p className="mt-1 text-xs text-muted-foreground">{completion}% de conclusão geral</p></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">Hábitos hoje</p><div className="rounded-lg bg-sky-500/10 p-2 text-sky-600 dark:text-sky-400"><Repeat className="size-4" /></div></div><p className="mt-3 text-3xl font-semibold tracking-tight">{habitsDash.doneTodayCount}/{habitsDash.todayTotal}</p><p className="mt-1 text-xs text-muted-foreground">{habitsDash.rate}% de consistência hoje</p></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">Projetos / Inbox</p><div className="rounded-lg bg-violet-500/10 p-2 text-violet-600 dark:text-violet-400"><FolderKanban className="size-4" /></div></div><p className="mt-3 text-3xl font-semibold tracking-tight">{activeProjects}</p><p className="mt-1 text-xs text-muted-foreground">{inboxCount} item(ns) na inbox</p></CardContent></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Tarefas de hoje</CardTitle><CardDescription>Foco no que importa agora.</CardDescription></div><Link href="/tasks" className={buttonVariants({ variant: "ghost", size: "sm" })}>Ver tarefas <ArrowRight className="size-4" /></Link></CardHeader>
          <CardContent>{todayTasks.length === 0 ? <div className="rounded-lg border border-dashed p-6 text-center"><p className="text-sm font-medium">Nada marcado para hoje</p><p className="mt-1 text-sm text-muted-foreground">Use as tarefas para planejar seu dia e manter o controle.</p><Link href="/tasks" className={buttonVariants({ className: "mt-4" })}>Criar tarefa</Link></div> : <TaskListCompact tasks={todayTasks} />}</CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Metas em andamento</CardTitle><CardDescription>Progresso médio: {goalsAvg}%</CardDescription></div><Link href="/goals" className={buttonVariants({ variant: "ghost", size: "sm" })}>Ver</Link></CardHeader>
          <CardContent className="space-y-3">{activeGoals.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma meta ativa.</p> : activeGoals.slice(0, 4).map(({ goal: g }) => (<div key={g.id} className="space-y-1"><div className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{g.title}</span><span className="text-xs text-muted-foreground">{g.progressPercent}%</span></div><div className="h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${g.progressPercent}%` }} /></div></div>))}</CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Hábitos de hoje</CardTitle><CardDescription>Consistência diária.</CardDescription></div><Link href="/habits" className={buttonVariants({ variant: "ghost", size: "sm" })}>Ver</Link></CardHeader>
          <CardContent className="space-y-2">{habitsDash.todayItems.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum hábito para hoje.</p> : habitsDash.todayItems.slice(0, 6).map((i) => (<div key={i.habit.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"><span className="truncate">{i.habit.name}</span><span className={i.doneToday ? "text-emerald-600 dark:text-emerald-400 text-xs" : "text-muted-foreground text-xs"}>{i.doneToday ? "Feito" : "Pendente"}</span></div>))}</CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Áreas da vida</CardTitle><CardDescription>Pilares pessoais.</CardDescription></div><Link href="/areas" className={buttonVariants({ variant: "ghost", size: "sm" })}>Ver</Link></CardHeader>
          <CardContent><div className="grid grid-cols-2 gap-2">{areas.slice(0, 6).map((a) => (<Link key={a.id} href={`/areas/${a.id}`} className="rounded-lg border bg-muted/30 px-3 py-3 text-sm hover:bg-muted/60 transition-colors"><span className="inline-flex items-center gap-2"><span className="size-2 rounded-full" style={{ backgroundColor: a.color }} />{a.name}</span></Link>))}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Roda da Vida</CardTitle><CardDescription>Última avaliação.</CardDescription></div><Link href="/wheel" className={buttonVariants({ variant: "ghost", size: "sm" })}>Abrir</Link></CardHeader>
          <CardContent>{!latestWheel ? <p className="text-sm text-muted-foreground">Nenhuma avaliação ainda. Faça sua primeira Roda da Vida.</p> : (<div className="space-y-2"><p className="text-sm font-medium">Data: {latestWheel.assessment.date}</p><div className="space-y-1.5">{latestWheel.scores.slice(0, 5).map((s) => (<div key={s.id} className="flex items-center justify-between text-xs"><span className="text-muted-foreground truncate">{s.areaName}</span><span className="font-medium">{s.score}/10</span></div>))}</div></div>)}</CardContent>
        </Card>
      </div>

      <KnowledgeWidgets data={knowledge} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Rotinas</CardTitle><CardDescription>Suas rotinas pessoais.</CardDescription></div><Link href="/routines" className={buttonVariants({ variant: "ghost", size: "sm" })}>Ver</Link></CardHeader>
          <CardContent className="space-y-2">{routines.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma rotina criada.</p> : routines.slice(0, 5).map((r) => (<Link key={r.id} href={`/routines/${r.id}`} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm hover:bg-muted/40"><span>{r.name}</span><span className="text-xs text-muted-foreground">{r.isActive ? "Ativa" : "Inativa"}</span></Link>))}</CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0"><div className="space-y-1"><CardTitle className="text-base">Próximos passos</CardTitle><CardDescription>Atalhos rápidos.</CardDescription></div><CalendarDays className="size-4 text-muted-foreground" /></CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            <Link href="/planning" className="rounded-lg border px-3 py-3 text-sm hover:bg-muted/40">Planejamento semanal/mensal</Link>
            <Link href="/goals" className="rounded-lg border px-3 py-3 text-sm hover:bg-muted/40">Criar/atualizar metas</Link>
            <Link href="/habits" className="rounded-lg border px-3 py-3 text-sm hover:bg-muted/40">Registrar hábitos</Link>
            <Link href="/wheel" className="rounded-lg border px-3 py-3 text-sm hover:bg-muted/40">Avaliar Roda da Vida</Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
