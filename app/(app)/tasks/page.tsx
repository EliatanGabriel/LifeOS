import { CheckSquare, ListTodo, CheckCircle2, CalendarClock, CircleAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { TasksClient } from "@/features/tasks/components/tasks-client";
import { TaskCreateDialog } from "@/features/tasks/components/task-create-dialog";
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
  const view = (["today", "upcoming", "overdue", "done", "no-date"].includes(sp.view ?? "") ? sp.view : "all") as "all" | "today" | "upcoming" | "overdue" | "done" | "no-date";

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <PageHeader
        title="Tarefas"
        description="Organize o que precisa ser feito, com prioridade, prazos e subtarefas."
        action={<TaskCreateDialog categories={categories} projects={projects} goals={goals} areas={areas} />}
      />

      {/* Indicadores (dados reais, atualizam com as mudanças) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<ListTodo className="size-4" />} label="Pendentes" value={summary.pending} />
        <StatCard icon={<CheckCircle2 className="size-4" />} label="Concluídas" value={summary.done} accent="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" />
        <StatCard icon={<CalendarClock className="size-4" />} label="Para hoje" value={summary.today} accent="bg-blue-500/10 text-blue-600 dark:text-blue-300" />
        <StatCard icon={<CircleAlert className="size-4" />} label="Atrasadas" value={summary.overdue} accent={summary.overdue > 0 ? "bg-rose-500/10 text-rose-600 dark:text-rose-400" : undefined} valueClassName={summary.overdue > 0 ? "text-rose-600 dark:text-rose-400" : undefined} />
      </div>

      {/* Área principal — listagem aproveita toda a largura */}
      {tasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title="Nenhuma tarefa ainda" description="Crie sua primeira tarefa para começar a organizar seu dia." action={<TaskCreateDialog categories={categories} projects={projects} goals={goals} areas={areas} />} />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Suas tarefas</h2>
            <p className="text-sm text-muted-foreground">{summary.total} no total</p>
          </div>
          <TasksClient initialTasks={tasks} categories={categories} projects={projects} subitems={subitems} initialView={view} projectIdFilter={sp.project} goals={goals} areas={areas} />
        </div>
      )}
    </div>
  );
}
