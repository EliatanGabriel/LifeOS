import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, CalendarDays, Clock, Flag, FolderKanban, Target, MapPin, Repeat, Bell, Timer, Tag, ListChecks } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants, Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn, formatDateBR } from "@/lib/utils";
import { formatDuration } from "@/features/focus/format";
import { getTaskById, getCategories, getProjectsLite, getGoalsLite, getAreasLite, getSubitems, getTaskHistory, getTaskTimeEntries, getTaskTimeSpentSec } from "@/features/tasks/queries";
import { setTaskStatusAction } from "@/features/tasks/actions";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";

const PRIORITY_LABEL = { low: "Baixa", medium: "Média", high: "Alta", urgent: "Urgente" } as const;
const STATUS_LABEL = { todo: "Pendente", doing: "Em andamento", done: "Concluída" } as const;
const RECURRENCE_LABEL: Record<string, string> = { none: "Não se repete", daily: "Diária", weekly: "Semanal", monthly: "Mensal", custom: "Personalizada" };
const ACTIVITY_LABEL: Record<string, string> = { "task.created": "Tarefa criada", "task.updated": "Tarefa atualizada", "task.completed": "Concluída", "task.reopened": "Reaberta", "task.deleted": "Excluída" };

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await getTaskById(id);
  if (!task) notFound();

  const [related, subitems, history, timeEntries, timeSpentSec, categories, projects, goals, areas] = await Promise.all([
    getRelatedItems("task", id), getSubitems(id), getTaskHistory(id), getTaskTimeEntries(id), getTaskTimeSpentSec(id),
    getCategories(), getProjectsLite(), getGoalsLite(), getAreasLite(),
  ]);

  const done = task.status === "done";
  const subDone = subitems.filter((s) => s.done).length;
  const projectName = projects.find((p) => p.id === task.projectId)?.name ?? task.projectName ?? null;
  const goalName = goals.find((g) => g.id === task.goalId)?.name ?? null;
  const areaName = areas.find((a) => a.id === task.areaId)?.name ?? null;
  const categoryName = categories.find((c) => c.id === task.categoryId)?.name ?? task.categoryName ?? null;

  async function toggle() { "use server"; await setTaskStatusAction(id, done ? "todo" : "done"); }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/tasks" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={task.title} description={task.description ?? "Tarefa"} />
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{STATUS_LABEL[task.status]}</Badge>
          <Badge variant="outline">{PRIORITY_LABEL[task.priority]}</Badge>
          {categoryName ? <Badge variant="outline"><Tag className="size-3" />{categoryName}</Badge> : null}
        </div>
        <form action={toggle} className="mt-3"><Button variant="outline" size="sm">{done ? <Circle className="size-4" /> : <CheckCircle2 className="size-4" />}{done ? "Reabrir" : "Concluir"}</Button></form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Info icon={<CalendarDays className="size-4" />} label="Data" value={task.dueDate ? `${formatDateBR(task.dueDate)}${task.dueTime ? ` ${task.dueTime}` : ""}` : "Sem data"} />
        <Info icon={<Flag className="size-4" />} label="Prioridade" value={PRIORITY_LABEL[task.priority]} />
        <Info icon={<Timer className="size-4" />} label="Estimativa / tempo" value={`${task.estimateMinutes ? `${task.estimateMinutes}min` : "—"} · ${formatDuration(timeSpentSec)}`} />
        <Info icon={<Repeat className="size-4" />} label="Recorrência" value={`${RECURRENCE_LABEL[task.recurrence]}${task.recurrence === "custom" ? ` (${task.recurrenceIntervalDays ?? 1}d)` : ""}`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {projectName ? <LinkCard icon={<FolderKanban className="size-4" />} label="Projeto" value={projectName} href={task.projectId ? `/projects/${task.projectId}` : "/projects"} /> : null}
        {goalName ? <LinkCard icon={<Target className="size-4" />} label="Meta" value={goalName} href={task.goalId ? `/goals/${task.goalId}` : "/goals"} /> : null}
        {areaName ? <Card><CardContent className="p-4 text-sm"><span className="inline-flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-4" />Área</span><p className="mt-1 font-medium">{areaName}</p></CardContent></Card> : null}
        {task.reminderAt ? <Card><CardContent className="p-4 text-sm"><span className="inline-flex items-center gap-1.5 text-muted-foreground"><Bell className="size-4" />Lembrete</span><p className="mt-1 font-medium">{formatDateBR(task.reminderAt.slice(0, 10))} {task.reminderAt.slice(11, 16)}</p></CardContent></Card> : null}
      </div>

      {/* Subtarefas / checklist */}
      <Card>
        <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><ListChecks className="size-4" />Subtarefas / checklist</CardTitle><CardDescription>{subDone}/{subitems.length} concluída(s)</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          {subitems.length > 0 ? <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${subitems.length ? Math.round((subDone / subitems.length) * 100) : 0}%` }} /></div> : <p className="text-sm text-muted-foreground">Sem subtarefas.</p>}
          {subitems.map((s) => <p key={s.id} className={`text-sm ${s.done ? "line-through text-muted-foreground" : ""}`}>· {s.title}</p>)}
        </CardContent>
      </Card>

      {/* Histórico de alterações */}
      <Card>
        <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Clock className="size-4" />Histórico de alterações</CardTitle></CardHeader>
        <CardContent className="space-y-1.5">{history.length === 0 ? <p className="text-sm text-muted-foreground">Sem alterações registradas.</p> : history.map((h) => <p key={h.id} className="text-xs text-muted-foreground"><span className="text-foreground">{ACTIVITY_LABEL[h.type] ?? h.type}</span> · {formatDateBR(h.createdAt.slice(0, 10))} {h.createdAt.slice(11, 16)}</p>)}</CardContent>
      </Card>

      {/* Registro de tempo (time_entries — módulo Foco) */}
      <Card>
        <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Timer className="size-4" />Registro de tempo</CardTitle><CardDescription>{formatDuration(timeSpentSec)} registrado(s) · {timeEntries.length} registro(s)</CardDescription></CardHeader>
        <CardContent className="space-y-1.5">{timeEntries.length === 0 ? <p className="text-sm text-muted-foreground">Sem registros. Use o módulo Foco.</p> : timeEntries.slice(0, 10).map((t) => <p key={t.id} className="text-xs text-muted-foreground">{formatDateBR(t.date)} · {formatDuration(t.durationSec)} · {t.title}</p>)}<Link href="/focus" className="text-xs text-primary hover:underline">Registrar tempo</Link></CardContent>
      </Card>

      <RelatedContent entityType="task" entityId={id} related={related} />
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <Card><CardContent className="p-4"><span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</span><p className="mt-1.5 text-sm font-medium">{value}</p></CardContent></Card>;
}
function LinkCard({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href: string }) {
  return <Link href={href} className="block rounded-xl border bg-card p-4 hover:bg-muted/40"><span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</span><p className="mt-1.5 text-sm font-medium">{value}</p></Link>;
}
