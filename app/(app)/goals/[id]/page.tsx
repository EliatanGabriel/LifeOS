import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, Plus, Trash2, CalendarDays, Target, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants, Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getGoalById, getGoalMilestones, getGoalUpdates, getProjectsForGoal, getTasksForGoal, getLinkableTasks, getLinkableProjects } from "@/features/goals/queries";
import { addGoalMilestoneAction, addGoalUpdateAction, deleteGoalMilestoneAction, toggleGoalMilestoneAction } from "@/features/goals/actions";
import { GoalIntegrations } from "@/features/goals/components/goal-integrations";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";
import { cn, formatDateBR } from "@/lib/utils";
import { goalRemaining, isGoalOverdue, daysUntilDue, GOAL_STATUS_LABEL, GOAL_PRIORITY_LABEL, HORIZON_LABEL } from "@/features/goals/utils";

export default async function GoalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await getGoalById(id);
  if (!row) notFound();
  const goal = row.goal;

  const [milestones, updates, projects, tasks, related, linkableTasks, linkableProjects] = await Promise.all([
    getGoalMilestones(id), getGoalUpdates(id), getProjectsForGoal(id), getTasksForGoal(id), getRelatedItems("goal", id),
    getLinkableTasks(id), getLinkableProjects(id),
  ]);

  async function addMilestone(formData: FormData) { "use server"; formData.set("goalId", id); await addGoalMilestoneAction(formData); }
  async function addUpdate(formData: FormData) { "use server"; formData.set("goalId", id); await addGoalUpdateAction(formData); }
  async function toggleMilestone(formData: FormData) { "use server"; await toggleGoalMilestoneAction(String(formData.get("id"))); }
  async function deleteMilestone(formData: FormData) { "use server"; await deleteGoalMilestoneAction(String(formData.get("id"))); }

  const remaining = goalRemaining(goal);
  const overdue = isGoalOverdue(goal);
  const daysLeft = daysUntilDue(goal);
  const milestonesDone = milestones.filter((m) => m.doneAt).length;
  const milestonesPct = milestones.length ? Math.round((milestonesDone / milestones.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/goals" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={goal.title} description={goal.description ?? "Meta pessoal"} />
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{GOAL_STATUS_LABEL[goal.status] ?? goal.status}</Badge>
          <Badge variant="outline">{GOAL_PRIORITY_LABEL[goal.priority] ?? goal.priority}</Badge>
          <Badge variant="outline">{HORIZON_LABEL[goal.horizon] ?? goal.horizon}</Badge>
          {row.areaName ? <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">{row.areaColor ? <span className="size-2 rounded-full" style={{ backgroundColor: row.areaColor }} /> : null}{row.areaName}</span> : null}
          {overdue ? <span className="inline-flex items-center gap-1 rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-600"><AlertTriangle className="size-3" />Atrasada</span> : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Progresso</p><p className="mt-2 text-3xl font-semibold tabular-nums">{goal.progressPercent}%</p><div className="mt-2 h-2 rounded-full bg-muted" role="progressbar" aria-valuenow={goal.progressPercent} aria-valuemin={0} aria-valuemax={100}><div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, goal.progressPercent))}%` }} /></div>{goal.metricType === "numeric" ? <p className="mt-1 text-xs text-muted-foreground">{goal.currentValue}/{goal.targetValue} {goal.unit ?? ""}</p> : null}</CardContent></Card>
        <Card><CardContent className="p-5"><p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Target className="size-4" />Quanto falta</p><p className="mt-2 text-lg font-semibold">{remaining.label}</p>{goal.metricType === "numeric" ? <p className="mt-1 text-xs text-muted-foreground">{Math.max(0, 100 - goal.progressPercent)}% restante</p> : null}</CardContent></Card>
        <Card><CardContent className="p-5"><p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarDays className="size-4" />Período</p><p className="mt-2 text-sm font-medium">{goal.startDate ? `Início ${formatDateBR(goal.startDate)}` : "Sem data de início"}</p><p className="mt-0.5 text-sm font-medium">{goal.targetDate ? `Prazo ${formatDateBR(goal.targetDate)}` : "Sem prazo"}</p>{daysLeft !== null && goal.status === "active" ? <p className={`mt-1 text-xs ${daysLeft < 0 ? "text-rose-600" : "text-muted-foreground"}`}>{daysLeft < 0 ? `${Math.abs(daysLeft)} dia(s) atrasado(s)` : `${daysLeft} dia(s) restante(s)`}</p> : null}</CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Etapas / marcos</p><p className="mt-2 text-3xl font-semibold tabular-nums">{milestonesPct}%</p><p className="mt-1 text-xs text-muted-foreground">{milestonesDone}/{milestones.length} concluída(s)</p></CardContent></Card>
      </div>

      {goal.motivation ? <Card><CardHeader><CardTitle className="text-base">Motivação</CardTitle></CardHeader><CardContent><p className="whitespace-pre-wrap text-sm text-muted-foreground">{goal.motivation}</p></CardContent></Card> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Etapas / marcos</CardTitle><CardDescription>Divida a meta em passos concretos. {milestones.length > 0 ? `${milestonesDone}/${milestones.length} · ${milestonesPct}%` : ""}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <form action={addMilestone} className="flex flex-wrap gap-2"><Input name="title" placeholder="Novo marco..." required maxLength={160} className="min-w-[160px] flex-1" /><Input name="dueDate" type="date" className="w-[160px]" /><Button type="submit" size="icon"><Plus className="size-4" /></Button></form>
            <div className="space-y-2">{milestones.length === 0 ? <p className="text-sm text-muted-foreground">Sem marcos ainda.</p> : milestones.map((m) => (
              <div key={m.id} className="flex items-center gap-2 rounded-lg border p-2.5">
                <form action={toggleMilestone}><input type="hidden" name="id" value={m.id} /><button aria-label={m.doneAt ? "Marcar como pendente" : "Marcar como concluído"} className="text-muted-foreground hover:text-primary">{m.doneAt ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}</button></form>
                <div className="min-w-0 flex-1"><p className={cn("text-sm", m.doneAt && "text-muted-foreground line-through")}>{m.title}</p>{m.dueDate ? <p className="text-[11px] text-muted-foreground">{formatDateBR(m.dueDate)}</p> : null}</div>
                <form action={deleteMilestone}><input type="hidden" name="id" value={m.id} /><button aria-label="Excluir marco" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></form>
              </div>
            ))}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Atualização de progresso</CardTitle><CardDescription>Registre evolução e conquistas. Histórico completo.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <form action={addUpdate} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2"><Label>{goal.metricType === "numeric" ? `Valor atual (${goal.unit ?? ""})` : "Progresso (%)"}</Label><Input name="currentValue" type="number" step="any" defaultValue={goal.currentValue} /></div>
                <div className="space-y-2"><Label>Nota</Label><Input name="note" placeholder="O que avançou?" maxLength={300} /></div>
              </div>
              <Button type="submit">Registrar atualização</Button>
            </form>
            <div className="max-h-72 space-y-2 overflow-auto pr-1">{updates.length === 0 ? <p className="text-sm text-muted-foreground">Sem atualizações ainda.</p> : updates.map((u) => (
              <div key={u.id} className="rounded-lg border p-2.5 text-sm"><div className="flex items-center justify-between gap-2"><span className="font-medium tabular-nums">{u.progressPercent}%{u.currentValue !== null ? ` · ${u.currentValue}` : ""}</span><span className="text-[11px] text-muted-foreground">{formatDateBR(u.createdAt.slice(0, 10))}</span></div>{u.note ? <p className="mt-1 text-muted-foreground">{u.note}</p> : null}</div>
            ))}</div>
          </CardContent>
        </Card>
      </div>

      <GoalIntegrations
        goalId={id}
        linkedTasks={tasks.map((t) => ({ id: t.id, title: t.title, status: t.status }))}
        linkedProjects={projects.map((p) => ({ id: p.id, name: p.name, status: p.status }))}
        linkableTasks={linkableTasks}
        linkableProjects={linkableProjects}
      />

      <RelatedContent entityType="goal" entityId={id} related={related} />
    </div>
  );
}
