import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { getWeeklyPlans, getMonthlyPlans, getYearlyPlans } from "@/features/planning/queries";
import { saveWeeklyPlanAction, saveMonthlyPlanAction, saveYearlyPlanAction } from "@/features/planning/actions";
import { getTaskSummary } from "@/features/tasks/queries";
import { todayISO } from "@/lib/utils";

function startOfWeek(dateStr: string){ const d=new Date(dateStr+"T00:00:00"); const day=(d.getDay()+6)%7; d.setDate(d.getDate()-day); return d.toISOString().slice(0,10); }

export default async function PlanningPage() {
  const [weekly, monthly, yearly, summary] = await Promise.all([getWeeklyPlans(), getMonthlyPlans(), getYearlyPlans(), getTaskSummary()]);
  const today = todayISO();
  const currentWeek = startOfWeek(today);
  const currentMonth = today.slice(0,7);
  const currentYear = Number(today.slice(0,4));
  const week = weekly.find(w=>w.weekStart===currentWeek);
  const month = monthly.find(m=>m.month===currentMonth);
  const year = yearly.find(y=>y.year===currentYear);

  async function saveWeek(fd: FormData) { "use server"; await saveWeeklyPlanAction(fd); }
  async function saveMonth(fd: FormData) { "use server"; await saveMonthlyPlanAction(fd); }
  async function saveYear(fd: FormData) { "use server"; await saveYearlyPlanAction(fd); }

  return (
    <div className="space-y-6">
      <PageHeader title="Planejamento" description="Planeje a semana, o mês e o ano com reflexão e foco." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Tarefas pendentes</p><p className="mt-2 text-3xl font-semibold">{summary.pending}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Concluídas</p><p className="mt-2 text-3xl font-semibold">{summary.done}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Atrasadas</p><p className="mt-2 text-3xl font-semibold text-rose-600 dark:text-rose-400">{summary.overdue}</p></CardContent></Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">Planejamento semanal</CardTitle><CardDescription>Semana de {currentWeek}</CardDescription></CardHeader><CardContent><form action={saveWeek} className="space-y-3"><input type="hidden" name="weekStart" value={currentWeek} /><div className="space-y-2"><Label>Prioridades da semana</Label><Textarea name="priorities" defaultValue={week?.priorities ?? ""} rows={3} /></div><div className="space-y-2"><Label>Metas/objetivos em foco</Label><Textarea name="goalsText" defaultValue={week?.goalsText ?? ""} rows={3} /></div><div className="space-y-2"><Label>Conquistas</Label><Textarea name="wins" defaultValue={week?.wins ?? ""} rows={2} /></div><div className="space-y-2"><Label>Pendências e dificuldades</Label><Textarea name="pending" defaultValue={week?.pending ?? ""} rows={2} /></div><div className="space-y-2"><Label>Aprendizados</Label><Textarea name="lessons" defaultValue={week?.lessons ?? ""} rows={2} /></div><Button type="submit">Salvar semana</Button></form></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Planejamento mensal</CardTitle><CardDescription>Mês {currentMonth}</CardDescription></CardHeader><CardContent><form action={saveMonth} className="space-y-3"><input type="hidden" name="month" value={currentMonth} /><div className="space-y-2"><Label>Objetivos do mês</Label><Textarea name="objectives" defaultValue={month?.objectives ?? ""} rows={3} /></div><div className="space-y-2"><Label>Prioridades</Label><Textarea name="priorities" defaultValue={month?.priorities ?? ""} rows={3} /></div><div className="space-y-2"><Label>Conquistas</Label><Textarea name="wins" defaultValue={month?.wins ?? ""} rows={2} /></div><div className="space-y-2"><Label>Avaliação geral</Label><Textarea name="review" defaultValue={month?.review ?? ""} rows={3} /></div><Button type="submit">Salvar mês</Button></form></CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle className="text-base">Planejamento anual</CardTitle><CardDescription>Ano {currentYear}</CardDescription></CardHeader><CardContent><form action={saveYear} className="space-y-3"><input type="hidden" name="year" value={String(currentYear)} /><div className="grid gap-4 md:grid-cols-2"><div className="space-y-2"><Label>Visão / objetivos do ano</Label><Textarea name="vision" defaultValue={year?.vision ?? ""} rows={4} /></div><div className="space-y-2"><Label>Prioridades</Label><Textarea name="priorities" defaultValue={year?.priorities ?? ""} rows={4} /></div><div className="space-y-2"><Label>Conquistas importantes</Label><Textarea name="wins" defaultValue={year?.wins ?? ""} rows={3} /></div><div className="space-y-2"><Label>Revisão / lições</Label><Textarea name="review" defaultValue={year?.review ?? ""} rows={3} /></div></div><Button type="submit">Salvar ano</Button></form></CardContent></Card>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card><CardHeader><CardTitle className="text-base">Histórico semanal</CardTitle></CardHeader><CardContent className="space-y-2 max-h-72 overflow-auto">{weekly.length===0?<p className="text-sm text-muted-foreground">Sem registros.</p>:weekly.map(w=><div key={w.id} className="rounded-lg border p-3"><p className="text-sm font-medium">Semana {w.weekStart}</p><p className="text-xs text-muted-foreground line-clamp-2">{w.priorities || w.goalsText || "Sem detalhes"}</p></div>)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Histórico mensal</CardTitle></CardHeader><CardContent className="space-y-2 max-h-72 overflow-auto">{monthly.length===0?<p className="text-sm text-muted-foreground">Sem registros.</p>:monthly.map(m=><div key={m.id} className="rounded-lg border p-3"><p className="text-sm font-medium">{m.month}</p><p className="text-xs text-muted-foreground line-clamp-2">{m.objectives || m.review || "Sem detalhes"}</p></div>)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Histórico anual</CardTitle></CardHeader><CardContent className="space-y-2 max-h-72 overflow-auto">{yearly.length===0?<p className="text-sm text-muted-foreground">Sem registros.</p>:yearly.map(y=><div key={y.id} className="rounded-lg border p-3"><p className="text-sm font-medium">{y.year}</p><p className="text-xs text-muted-foreground line-clamp-2">{y.vision || y.review || "Sem detalhes"}</p></div>)}</CardContent></Card>
      </div>
    </div>
  );
}
