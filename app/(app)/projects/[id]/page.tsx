import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getProjectById } from "@/features/projects/queries";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";
import { getTasksWithMeta, getSubitemsForTasks, getCategories, getProjectsLite } from "@/features/tasks/queries";
import { TasksClient } from "@/features/tasks/components/tasks-client";
import { TaskForm } from "@/features/tasks/components/task-form";
import { formatDateBR, cn } from "@/lib/utils";

const statusLabel = { active:"Ativo", paused:"Pausado", done:"Concluído", archived:"Arquivado" } as const;
const statusClass = { active:"bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300", paused:"bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300", done:"bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300", archived:"bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" } as const;

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectById(id);
  if (!project) notFound();
  const [tasks, categories, projects, related] = await Promise.all([getTasksWithMeta(), getCategories(), getProjectsLite(), getRelatedItems("project", id)]);
  const projectTasks = tasks.filter((t) => t.projectId === id);
  const subitems = await getSubitemsForTasks(projectTasks.map((t) => t.id));
  const done = projectTasks.filter((t) => t.status === "done").length;
  const progress = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/projects" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={project.name} description={project.description ?? "Projeto pessoal"} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Status</p><div className="mt-2"><Badge variant="secondary" className={cn("border-0", statusClass[project.status])}>{statusLabel[project.status]}</Badge></div></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Progresso</p><p className="mt-2 text-2xl font-semibold">{progress}%</p><div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{width:`${progress}%`}} /></div><p className="mt-1 text-xs text-muted-foreground">{done}/{projectTasks.length} tarefas</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Prazo</p><p className="mt-2 text-sm font-medium inline-flex items-center gap-2"><Calendar className="size-4 text-muted-foreground" />{project.dueDate ? formatDateBR(project.dueDate) : "Sem prazo"}</p></CardContent></Card>
      </div>

      {project.notes && (
        <Card><CardHeader><CardTitle className="text-base">Observações</CardTitle></CardHeader><CardContent><p className="whitespace-pre-wrap text-sm text-muted-foreground">{project.notes}</p></CardContent></Card>
      )}

      <RelatedContent entityType="project" entityId={id} related={related} />

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit"><CardHeader><CardTitle className="text-base">Adicionar tarefa ao projeto</CardTitle><CardDescription>Esta tarefa já ficará vinculada.</CardDescription></CardHeader><CardContent><TaskForm categories={categories} projects={projects} defaultProjectId={project.id} /></CardContent></Card>
        <div className="space-y-4">
          <h2 className="text-base font-medium">Tarefas do projeto</h2>
          <TasksClient initialTasks={projectTasks} categories={categories} projects={projects} subitems={subitems} showHeader={true} projectIdFilter={project.id} />
        </div>
      </div>
    </div>
  );
}
