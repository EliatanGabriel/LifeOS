"use client";

import { useTransition } from "react";
import { CheckCircle2, Circle, Trash2, Calendar, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toggleTaskStatusAction, deleteTaskAction } from "../actions";

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: "todo" | "doing" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  dueDate: string | null;
};

const priorityLabel: Record<Task["priority"], string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

const priorityClass: Record<Task["priority"], string> = {
  low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  medium: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  high: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  urgent: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
};

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function TaskList({ tasks }: { tasks: Task[] }) {
  const [pending, startTransition] = useTransition();

  if (tasks.length === 0) {
    return null;
  }

  return (
    <ul className="divide-y divide-border rounded-xl border bg-card">
      {tasks.map((task) => {
        const done = task.status === "done";
        return (
          <li key={task.id} className="flex items-start gap-3 p-4">
            <button
              type="button"
              disabled={pending}
              onClick={() => startTransition(async () => { await toggleTaskStatusAction(task.id); })}
              className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-primary"
              aria-label={done ? "Marcar como pendente" : "Marcar como concluída"}
            >
              {done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5" />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className={cn("text-sm font-medium", done && "text-muted-foreground line-through")}>
                  {task.title}
                </p>
                <Badge variant="secondary" className={cn("border-0 text-[10px]", priorityClass[task.priority])}>
                  {priorityLabel[task.priority]}
                </Badge>
              </div>
              {task.description ? (
                <p className="mt-1 text-sm text-muted-foreground">{task.description}</p>
              ) : null}
              {task.dueDate ? (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="size-3.5" />
                  {formatDate(task.dueDate)}
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={pending}
              onClick={() => startTransition(async () => { await deleteTaskAction(task.id); })}
              className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
              aria-label="Excluir tarefa"
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

export function TaskListCompact({ tasks }: { tasks: Task[] }) {
  const [pending, startTransition] = useTransition();
  if (tasks.length === 0) return null;
  return (
    <ul className="space-y-2">
      {tasks.map((task) => {
        const done = task.status === "done";
        return (
          <li key={task.id} className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2.5">
            <button
              type="button"
              disabled={pending}
              onClick={() => startTransition(async () => { await toggleTaskStatusAction(task.id); })}
              className="shrink-0 text-muted-foreground hover:text-primary"
              aria-label={done ? "Marcar como pendente" : "Marcar como concluída"}
            >
              {done ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}
            </button>
            <span className={cn("min-w-0 flex-1 truncate text-sm", done && "text-muted-foreground line-through")}>
              {task.title}
            </span>
            {task.priority === "urgent" && !done ? <AlertCircle className="size-4 shrink-0 text-rose-500" /> : null}
          </li>
        );
      })}
    </ul>
  );
}
