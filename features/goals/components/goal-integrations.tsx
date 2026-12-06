"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, FolderKanban, CheckSquare, X, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { setTaskGoalAction, setProjectGoalAction, createTaskFromGoalAction, createProjectFromGoalAction } from "../actions";

type LinkedTask = { id: string; title: string; status: string };
type LinkedProject = { id: string; name: string; status: string };
type LinkableTask = { id: string; title: string; status: string; goalId: string | null };
type LinkableProject = { id: string; name: string; status: string; goalId: string | null };

const STATUS_PT: Record<string, string> = { todo: "A fazer", doing: "Em andamento", done: "Concluída", active: "Ativo", paused: "Pausado", archived: "Arquivado" };

function statusLabel(s: string) { return STATUS_PT[s] ?? s; }

export function GoalIntegrations({
  goalId, linkedTasks, linkedProjects, linkableTasks, linkableProjects,
}: { goalId: string; linkedTasks: LinkedTask[]; linkedProjects: LinkedProject[]; linkableTasks: LinkableTask[]; linkableProjects: LinkableProject[] }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [taskTitle, setTaskTitle] = React.useState("");
  const [projectName, setProjectName] = React.useState("");
  const [taskSel, setTaskSel] = React.useState("");
  const [projSel, setProjSel] = React.useState("");

  const run = (fn: () => Promise<unknown>) => startTransition(async () => { await fn(); router.refresh(); });

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      {/* TAREFAS */}
      <Card>
        <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><CheckSquare className="size-4" />Tarefas relacionadas</CardTitle><CardDescription>Transforme a meta em ações práticas.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          {/* criar nova tarefa vinculada */}
          <form onSubmit={(e) => { e.preventDefault(); const t = taskTitle.trim(); if (!t) return; run(async () => { await createTaskFromGoalAction(goalId, t); setTaskTitle(""); }); }} className="flex gap-2">
            <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Nova tarefa vinculada..." className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2 text-sm" />
            <Button type="submit" size="sm" disabled={pending || !taskTitle.trim()}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Criar</Button>
          </form>
          {/* vincular tarefa existente */}
          {linkableTasks.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select value={taskSel} onChange={(e) => setTaskSel(e.target.value)} className="min-w-0 flex-1 rounded-lg border bg-background px-2 py-2 text-sm"><option value="">Vincular tarefa existente...</option>{linkableTasks.map((t) => <option key={t.id} value={t.id}>{t.title}{t.goalId ? " (em outra meta)" : ""}</option>)}</select>
              <Button variant="outline" size="sm" disabled={pending || !taskSel} onClick={() => run(async () => { await setTaskGoalAction(taskSel, goalId); setTaskSel(""); })}>Vincular</Button>
            </div>
          ) : null}
          <div className="space-y-2">
            {linkedTasks.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma tarefa vinculada a esta meta.</p> : linkedTasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg border p-2.5">
                <Link href={`/tasks/${t.id}`} className={`min-w-0 truncate text-sm ${t.status === "done" ? "text-muted-foreground line-through" : ""}`}>{t.title}</Link>
                <div className="flex shrink-0 items-center gap-1.5"><Badge variant="outline" className="text-[10px]">{statusLabel(t.status)}</Badge><button onClick={() => run(() => setTaskGoalAction(t.id, null))} aria-label="Desvincular tarefa" className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><X className="size-3.5" /></button></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* PROJETOS */}
      <Card>
        <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><FolderKanban className="size-4" />Projetos relacionados</CardTitle><CardDescription>Conecte projetos que ajudam a alcançar a meta.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={(e) => { e.preventDefault(); const n = projectName.trim(); if (!n) return; run(async () => { await createProjectFromGoalAction(goalId, n); setProjectName(""); }); }} className="flex gap-2">
            <input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Novo projeto vinculado..." className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2 text-sm" />
            <Button type="submit" size="sm" disabled={pending || !projectName.trim()}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Criar</Button>
          </form>
          {linkableProjects.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select value={projSel} onChange={(e) => setProjSel(e.target.value)} className="min-w-0 flex-1 rounded-lg border bg-background px-2 py-2 text-sm"><option value="">Vincular projeto existente...</option>{linkableProjects.map((p) => <option key={p.id} value={p.id}>{p.name}{p.goalId ? " (em outra meta)" : ""}</option>)}</select>
              <Button variant="outline" size="sm" disabled={pending || !projSel} onClick={() => run(async () => { await setProjectGoalAction(projSel, goalId); setProjSel(""); })}>Vincular</Button>
            </div>
          ) : null}
          <div className="space-y-2">
            {linkedProjects.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum projeto vinculado. Vincule um projeto ou crie um novo.</p> : linkedProjects.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border p-2.5">
                <Link href={`/projects/${p.id}`} className="min-w-0 truncate text-sm font-medium">{p.name}</Link>
                <div className="flex shrink-0 items-center gap-1.5"><Badge variant="outline" className="text-[10px]">{statusLabel(p.status)}</Badge><button onClick={() => run(() => setProjectGoalAction(p.id, null))} aria-label="Desvincular projeto" className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><X className="size-3.5" /></button></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
