import { CheckSquare } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskForm } from "@/features/tasks/components/task-form";
import { TaskList } from "@/features/tasks/components/task-list";
import { getAllTasks, getTaskSummary } from "@/features/tasks/queries";

export default async function TasksPage() {
  const [tasks, summary] = await Promise.all([getAllTasks(), getTaskSummary()]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tarefas"
        description="Organize o que precisa ser feito e acompanhe suas prioridades."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Pendentes</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{summary.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Concluídas</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{summary.done}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Para hoje</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{summary.today}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Nova tarefa</CardTitle>
            <CardDescription>Adicione uma tarefa rapidamente. Você pode evoluir os detalhes depois.</CardDescription>
          </CardHeader>
          <CardContent>
            <TaskForm />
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
            <TaskList tasks={tasks} />
          )}
        </div>
      </div>
    </div>
  );
}
