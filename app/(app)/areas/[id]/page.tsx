import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getAreaById, getAreaDetails, getAreaStats } from "@/features/areas/queries";
import { cn, formatDateBR } from "@/lib/utils";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";

export default async function AreaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const area = await getAreaById(id);
  if (!area) notFound();
  const [details, stats, related] = await Promise.all([getAreaDetails(id), getAreaStats(id), getRelatedItems("area", id)]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/areas" className={cn(buttonVariants({variant:"ghost", size:"sm"}), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={area.name} description={area.description ?? "Área da vida"} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Progresso</p><p className="mt-2 text-3xl font-semibold">{stats.progress}%</p><div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{width:`${stats.progress}%`, backgroundColor:area.color}} /></div></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Metas</p><p className="mt-2 text-3xl font-semibold">{stats.goals}</p><p className="text-xs text-muted-foreground">{stats.activeGoals} ativas</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Projetos</p><p className="mt-2 text-3xl font-semibold">{stats.projects}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Hábitos / Tarefas</p><p className="mt-2 text-3xl font-semibold">{stats.habits} / {stats.tasks}</p></CardContent></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">Metas relacionadas</CardTitle></CardHeader><CardContent className="space-y-2">{details.goals.length===0 ? <p className="text-sm text-muted-foreground">Nenhuma meta vinculada.</p> : details.goals.map(g=><Link key={g.id} href={`/goals/${g.id}`} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/30"><div><p className="text-sm font-medium">{g.title}</p><p className="text-xs text-muted-foreground">{g.progressPercent}%</p></div><Badge variant="outline" className="text-[10px]">{g.status}</Badge></Link>)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Projetos relacionados</CardTitle></CardHeader><CardContent className="space-y-2">{details.projects.length===0 ? <p className="text-sm text-muted-foreground">Nenhum projeto vinculado.</p> : details.projects.map(p=><Link key={p.id} href={`/projects/${p.id}`} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/30"><div><p className="text-sm font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.dueDate ? `Prazo ${formatDateBR(p.dueDate)}` : "Sem prazo"}</p></div><Badge variant="outline" className="text-[10px]">{p.status}</Badge></Link>)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Hábitos relacionados</CardTitle></CardHeader><CardContent className="space-y-2">{details.habits.length===0 ? <p className="text-sm text-muted-foreground">Nenhum hábito vinculado.</p> : details.habits.map(h=><div key={h.id} className="flex items-center justify-between rounded-lg border p-3"><p className="text-sm font-medium">{h.name}</p><Badge variant="outline" className="text-[10px]">{h.status}</Badge></div>)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Tarefas relacionadas</CardTitle></CardHeader><CardContent className="space-y-2">{details.tasks.length===0 ? <p className="text-sm text-muted-foreground">Nenhuma tarefa vinculada.</p> : details.tasks.slice(0,12).map(t=><div key={t.id} className="flex items-center justify-between rounded-lg border p-3"><p className="text-sm">{t.title}</p><Badge variant="outline" className="text-[10px]">{t.status}</Badge></div>)}</CardContent></Card>
      </div>
      <RelatedContent entityType="area" entityId={id} related={related} />
    </div>
  );
}