import { CheckSquare } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskForm } from "@/features/tasks/components/task-form";
import { TasksClient } from "@/features/tasks/components/tasks-client";
import { getCategories, getProjectsLite, getTaskSummary, getTasksWithMeta, getSubitemsForTasks, getGoalsLite, getAreasLite } from "@/features/tasks/queries";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; project?: string }>;
}) {
  const sp = await searchParams;
  const [tasks, summary, categories, projects, goals, areas] = await Promise.all([
    getTasksWithMeta(),
    getTaskSummary(),
    getCategories(),
    getProjectsLite(),
    getGoalsLite(),
    getAreasLite(),
  ]);
  const subitems = await getSubitemsForTasks(tasks.map((t) => t.id));
  const view = (sp.view === "today" || sp.view === "upcoming" || sp.view === "overdue" || sp.view === "done" ? sp.view : "all") as "all"|"today"|"upcoming"|"overdue"|"done";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tarefas"
        description="Organize o que precisa ser feito, com prioridade, prazos e subtarefas."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Pendentes</p><p className="mt-2 text-3xl font-semibold tracking-tight">{summary.pending}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Concluídas</p><p className="mt-2 text-3xl font-semibold tracking-tight">{summary.done}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Para hoje</p><p className="mt-2 text-3xl font-semibold tracking-tight">{summary.today}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Atrasadas</p><p className="mt-2 text-3xl font-semibold tracking-tight text-rose-600 dark:text-rose-400">{summary.overdue}</p></CardContent></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Nova tarefa</CardTitle>
            <CardDescription>Capture o que precisa ser feito. Você pode detalhar depois.</CardDescription>
          </CardHeader>
          <CardContent>
            <TaskForm categories={categories} projects={projects} goals={goals} areas={areas} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Suas tarefas</h2>
            <p className="text-sm text-muted-foreground">{summary.total} no total</p>
          </div>
          {tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="Nenhuma tarefa ainda"
              description="Crie sua primeira tarefa para começar a organizar seu dia."
            />
          ) : (
            <TasksClient initialTasks={tasks} categories={categories} projects={projects} subitems={subitems} initialView={view} projectIdFilter={sp.project} />
          )}
        </div>
      </div>
    </div>
  );
}
