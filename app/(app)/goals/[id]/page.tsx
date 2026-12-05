import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants, Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getGoalById, getGoalMilestones, getGoalUpdates, getProjectsForGoal, getTasksForGoal } from "@/features/goals/queries";
import { addGoalMilestoneAction, addGoalUpdateAction, deleteGoalMilestoneAction, toggleGoalMilestoneAction } from "@/features/goals/actions";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";
import { cn, formatDateBR } from "@/lib/utils";

export default async function GoalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await getGoalById(id);
  if (!row) notFound();
  const goal = row.goal;
  const [milestones, updates, projects, tasks, related] = await Promise.all([getGoalMilestones(id), getGoalUpdates(id), getProjectsForGoal(id), getTasksForGoal(id), getRelatedItems("goal", id)]);

  async function addMilestone(formData: FormData) { "use server"; formData.set("goalId", id); await addGoalMilestoneAction(formData); }
  async function addUpdate(formData: FormData) { "use server"; formData.set("goalId", id); await addGoalUpdateAction(formData); }
  async function toggleMilestone(formData: FormData) { "use server"; await toggleGoalMilestoneAction(String(formData.get("id"))); }
  async function deleteMilestone(formData: FormData) { "use server"; await deleteGoalMilestoneAction(String(formData.get("id"))); }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/goals" className={cn(buttonVariants({variant:"ghost",size:"sm"}), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={goal.title} description={goal.description ?? "Meta pessoal"} />
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Progresso</p><p className="mt-2 text-3xl font-semibold">{goal.progressPercent}%</p><div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{width:`${goal.progressPercent}%`}} /></div>{goal.metricType==="numeric" && <p className="mt-1 text-xs text-muted-foreground">{goal.currentValue}/{goal.targetValue} {goal.unit ?? ""}</p>}</CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Status</p><div className="mt-2"><Badge variant="secondary">{goal.status}</Badge></div><p className="mt-2 text-xs text-muted-foreground">{goal.horizon === "short"?"Curto prazo":goal.horizon==="medium"?"Médio prazo":"Longo prazo"}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Prazo</p><p className="mt-2 text-sm font-medium">{goal.targetDate ? formatDateBR(goal.targetDate) : "Sem prazo"}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Área</p><p className="mt-2 text-sm font-medium">{row.areaName ?? "Sem área"}</p></CardContent></Card>
      </div>

      {goal.motivation && <Card><CardHeader><CardTitle className="text-base">Motivação</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{goal.motivation}</p></CardContent></Card>}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Etapas / marcos</CardTitle><CardDescription>Divida a meta em passos concretos.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <form action={addMilestone} className="flex gap-2"><Input name="title" placeholder="Novo marco..." required maxLength={160} /><Input name="dueDate" type="date" className="w-[160px]" /><Button type="submit" size="icon"><Plus className="size-4" /></Button></form>
            <div className="space-y-2">{milestones.length===0 ? <p className="text-sm text-muted-foreground">Sem marcos ainda.</p> : milestones.map(m=>(
              <div key={m.id} className="flex items-center gap-2 rounded-lg border p-2.5">
                <form action={toggleMilestone}><input type="hidden" name="id" value={m.id} /><button className="text-muted-foreground hover:text-primary">{m.doneAt ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}</button></form>
                <div className="min-w-0 flex-1"><p className={cn("text-sm", m.doneAt && "line-through text-muted-foreground")}>{m.title}</p>{m.dueDate && <p className="text-[11px] text-muted-foreground">{formatDateBR(m.dueDate)}</p>}</div>
                <form action={deleteMilestone}><input type="hidden" name="id" value={m.id} /><button className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></form>
              </div>
            ))}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Atualização de progresso</CardTitle><CardDescription>Registre evolução e conquistas.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <form action={addUpdate} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2"><Label>{goal.metricType==="numeric" ? `Valor atual (${goal.unit ?? ""})` : "Progresso (%)"}</Label><Input name="currentValue" type="number" step="any" defaultValue={goal.currentValue} /></div>
                <div className="space-y-2"><Label>Nota</Label><Input name="note" placeholder="O que avançou?" maxLength={300} /></div>
              </div>
              <Button type="submit">Registrar atualização</Button>
            </form>
            <div className="space-y-2 max-h-72 overflow-auto pr-1">{updates.length===0 ? <p className="text-sm text-muted-foreground">Sem atualizações ainda.</p> : updates.map(u=>(
              <div key={u.id} className="rounded-lg border p-2.5 text-sm"><div className="flex items-center justify-between gap-2"><span className="font-medium">{u.progressPercent}%</span><span className="text-[11px] text-muted-foreground">{formatDateBR(u.createdAt.slice(0,10))}</span></div>{u.note && <p className="mt-1 text-muted-foreground">{u.note}</p>}</div>
            ))}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">Projetos relacionados</CardTitle></CardHeader><CardContent className="space-y-2">{projects.length===0 ? <p className="text-sm text-muted-foreground">Nenhum projeto vinculado. Vincule pelo campo de projeto (edição no banco/fluxo futuro) ou crie tarefas/projetos com contexto.</p> : projects.map(p=><Link key={p.id} href={`/projects/${p.id}`} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/30"><span className="text-sm font-medium">{p.name}</span><Badge variant="outline" className="text-[10px]">{p.status}</Badge></Link>)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Tarefas relacionadas</CardTitle></CardHeader><CardContent className="space-y-2">{tasks.length===0 ? <p className="text-sm text-muted-foreground">Nenhuma tarefa vinculada a esta meta.</p> : tasks.map(t=><div key={t.id} className="flex items-center justify-between rounded-lg border p-3"><span className={cn("text-sm", t.status==="done" && "line-through text-muted-foreground")}>{t.title}</span><Badge variant="outline" className="text-[10px]">{t.status}</Badge></div>)}</CardContent></Card>
      </div>
      <RelatedContent entityType="goal" entityId={id} related={related} />
    </div>
  );
}