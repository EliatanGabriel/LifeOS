"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Circle, FolderKanban, Link2, ListChecks, Plus, Target, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { makePriorityItem } from "../lists";
import type { GoalOption, PriorityItem, ProjectOption, TaskOption } from "../types";

const TASK_STATUS_LABEL: Record<string, string> = { todo: "A fazer", doing: "Em andamento", done: "Concluída" };

type Props = {
  items: PriorityItem[];
  onChange: (items: PriorityItem[]) => void;
  tasks: TaskOption[];
  goals: GoalOption[];
  projects: ProjectOption[];
  /** Permite vincular meta/projeto por item (semanal/mensal). Tarefa sempre disponível. */
  allowGoalProjectLink?: boolean;
};

export function PriorityListEditor({ items, onChange, tasks, goals, projects, allowGoalProjectLink = true }: Props) {
  const [draft, setDraft] = useState("");
  const [expandedLinks, setExpandedLinks] = useState<Set<string>>(new Set());

  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const goalById = new Map(goals.map((g) => [g.id, g]));
  const projectById = new Map(projects.map((p) => [p.id, p]));

  function add() {
    const text = draft.trim();
    if (!text) return;
    onChange([...items, makePriorityItem(text)]);
    setDraft("");
  }

  function update(id: string, patch: Partial<PriorityItem>) {
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  function remove(id: string) {
    onChange(items.filter((i) => i.id !== id));
  }

  function move(id: string, dir: -1 | 1) {
    const idx = items.findIndex((i) => i.id === id);
    if (idx < 0) return;
    const next = [...items];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  }

  function toggleLinks(id: string) {
    setExpandedLinks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const notDoneTasks = tasks.filter((t) => t.status !== "done");
  const activeGoals = goals.filter((g) => g.status === "active");
  const activeProjects = projects.filter((p) => p.status === "active");

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
          Nenhuma prioridade ainda. Adicione o que é mais importante.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => {
            const task = item.taskId ? taskById.get(item.taskId) : null;
            const goal = item.goalId ? goalById.get(item.goalId) : null;
            const project = item.projectId ? projectById.get(item.projectId) : null;
            const linksOpen = expandedLinks.has(item.id);
            return (
              <li key={item.id} className="rounded-lg border border-border/70 bg-background/60 p-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => update(item.id, { done: !item.done })}
                    className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors", item.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-border hover:border-foreground/40")}
                    aria-label={item.done ? "Marcar como não concluída" : "Marcar como concluída"}
                    aria-pressed={item.done}
                  >
                    {item.done ? <Check className="size-3" /> : <Circle className="size-3 opacity-0" />}
                  </button>
                  <Input
                    value={item.text}
                    onChange={(e) => update(item.id, { text: e.target.value })}
                    className={cn("h-8 flex-1 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-1", item.done && "text-muted-foreground line-through")}
                    placeholder="Prioridade"
                  />
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => toggleLinks(item.id)} aria-label="Vincular tarefa, meta ou projeto" title="Vincular" className={linksOpen || task || goal || project ? "text-primary" : "text-muted-foreground"}>
                      <Link2 className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(item.id, -1)} disabled={idx === 0} aria-label="Mover para cima" className="text-muted-foreground">
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(item.id, 1)} disabled={idx === items.length - 1} aria-label="Mover para baixo" className="text-muted-foreground">
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => remove(item.id)} aria-label="Remover" className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {(task || goal || project) ? (
                  <div className="mt-2 flex flex-wrap gap-1.5 pl-7">
                    {task ? (
                      <Link href="/tasks" className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground">
                        <ListChecks className="size-3" /> {task.title}
                        <Badge variant={task.status === "done" ? "secondary" : "outline"} className="h-4 px-1 text-[10px]">{TASK_STATUS_LABEL[task.status] ?? task.status}</Badge>
                      </Link>
                    ) : null}
                    {goal ? (
                      <Link href="/goals" className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground">
                        <Target className="size-3" /> {goal.title}
                        <Badge variant="outline" className="h-4 px-1 text-[10px]">{goal.progressPercent}%</Badge>
                      </Link>
                    ) : null}
                    {project ? (
                      <Link href="/projects" className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground">
                        <FolderKanban className="size-3" /> {project.name}
                      </Link>
                    ) : null}
                  </div>
                ) : null}

                {linksOpen ? (
                  <div className="mt-2 space-y-2 rounded-lg border border-border/60 bg-muted/30 p-2.5 pl-7">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">Integração com outros módulos</span>
                      <button type="button" onClick={() => toggleLinks(item.id)} className="text-muted-foreground hover:text-foreground" aria-label="Fechar"><X className="size-3.5" /></button>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-muted-foreground">Tarefa existente</span>
                      <select
                        value={item.taskId ?? ""}
                        onChange={(e) => update(item.id, { taskId: e.target.value || null })}
                        className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs"
                      >
                        <option value="">— Nenhuma —</option>
                        {notDoneTasks.map((t) => <option key={t.id} value={t.id}>{t.title}{t.dueDate ? ` · ${t.dueDate}` : ""}</option>)}
                        {item.taskId && !notDoneTasks.some((t) => t.id === item.taskId) && task ? <option value={item.taskId}>{task.title} (concluída)</option> : null}
                      </select>
                    </label>
                    {allowGoalProjectLink ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="block space-y-1">
                          <span className="text-[11px] text-muted-foreground">Meta</span>
                          <select value={item.goalId ?? ""} onChange={(e) => update(item.id, { goalId: e.target.value || null })} className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs">
                            <option value="">— Nenhuma —</option>
                            {activeGoals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                            {item.goalId && !activeGoals.some((g) => g.id === item.goalId) && goal ? <option value={item.goalId}>{goal.title}</option> : null}
                          </select>
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-muted-foreground">Projeto</span>
                          <select value={item.projectId ?? ""} onChange={(e) => update(item.id, { projectId: e.target.value || null })} className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs">
                            <option value="">— Nenhum —</option>
                            {activeProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                            {item.projectId && !activeProjects.some((p) => p.id === item.projectId) && project ? <option value={item.projectId}>{project.name}</option> : null}
                          </select>
                        </label>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder="Adicionar prioridade…"
          className="h-9 flex-1"
        />
        <Button type="button" variant="secondary" size="sm" onClick={add} disabled={!draft.trim()}>
          <Plus className="size-4" /> Adicionar
        </Button>
      </div>
    </div>
  );
}
