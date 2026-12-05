import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getTasksWithMeta } from "@/features/tasks/queries";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tasks = await getTasksWithMeta();
  const task = tasks.find((t) => t.id === id);
  if (!task) notFound();
  const related = await getRelatedItems("task", id);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/tasks" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={task.title} description={task.description ?? "Tarefa"} />
      </div>
      <Card><CardContent className="p-4 text-sm text-muted-foreground">Status: {task.status} · Prioridade: {task.priority}{task.dueDate ? ` · Prazo: ${task.dueDate}` : ""}</CardContent></Card>
      <RelatedContent entityType="task" entityId={id} related={related} />
      <Card><CardHeader><CardTitle className="text-base">Notas relacionadas</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Use “Relacionar” acima para vincular notas, documentos, base de conhecimento e outros registros a esta tarefa.</CardContent></Card>
    </div>
  );
}
