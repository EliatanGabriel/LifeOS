"use client";

import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, Circle, Clock, ListTodo, LayoutGrid, Pencil, Trash2, Plus, Calendar, Search, ChevronDown, ChevronRight } from "lucide-react";
import { cn, todayISO, formatDateBR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import { toggleTaskStatusAction, deleteTaskAction, updateTaskAction, setTaskStatusAction, addSubitemAction, toggleSubitemAction, deleteSubitemAction } from "../actions";
import type { TaskRow } from "../queries";

type Subitem = { id: string; taskId: string; title: string; done: boolean };
type Option = { id: string; name: string; color?: string };

const priorityLabel = { low: "Baixa", medium: "Média", high: "Alta", urgent: "Urgente" } as const;
const statusLabel = { todo: "Pendente", doing: "Em andamento", done: "Concluída" } as const;
const priorityClass = {
  low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  medium: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  high: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  urgent: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
} as const;

type View = "all" | "today" | "upcoming" | "overdue" | "done";

export function TasksClient({
  initialTasks,
  categories,
  projects,
  subitems,
  initialView = "all",
  showHeader = true,
  projectIdFilter,
}: {
  initialTasks: TaskRow[];
  categories: Option[];
  projects: Option[];
  subitems: Subitem[];
  initialView?: View;
  showHeader?: boolean;
  projectIdFilter?: string;
}) {
  const [view, setView] = useState<View>(initialView);
  const [q, setQ] = useState("");
  const [priority, setPriority] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("due");
  const [mode, setMode] = useState<"list" | "kanban">("list");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const today = todayISO();

  const subsByTask = useMemo(() => {
    const m = new Map<string, Subitem[]>();
    for (const s of subitems) {
      const arr = m.get(s.taskId) ?? [];
      arr.push(s); m.set(s.taskId, arr);
    }
    return m;
  }, [subitems]);

  const filtered = useMemo(() => {
    let list = [...initialTasks];
    if (projectIdFilter) list = list.filter((t) => t.projectId === projectIdFilter);
    if (view === "today") list = list.filter((t) => t.dueDate === today && t.status !== "done");
    if (view === "upcoming") list = list.filter((t) => t.dueDate && t.dueDate >= today && t.status !== "done");
    if (view === "overdue") list = list.filter((t) => t.dueDate && t.dueDate < today && t.status !== "done");
    if (view === "done") list = list.filter((t) => t.status === "done");
    if (view === "all") list = list.filter(() => true);
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(s) || (t.description ?? "").toLowerCase().includes(s));
    }
    if (priority !== "all") list = list.filter((t) => t.priority === priority);
    if (category !== "all") list = list.filter((t) => t.categoryId === category);
    list.sort((a, b) => {
      if (sort === "priority") {
        const w = { urgent: 0, high: 1, medium: 2, low: 3 };
        return (w[a.priority] - w[b.priority]) || (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
      }
      if (sort === "created") return b.createdAt.localeCompare(a.createdAt);
      // due
      if (a.status === "done" && b.status !== "done") return 1;
      if (b.status === "done" && a.status !== "done") return -1;
      return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") || (a.dueTime ?? "").localeCompare(b.dueTime ?? "");
    });
    return list;
  }, [initialTasks, view, q, priority, category, sort, today, projectIdFilter]);

  const counts = useMemo(() => {
    const base = projectIdFilter ? initialTasks.filter((t) => t.projectId === projectIdFilter) : initialTasks;
    return {
      all: base.length,
      today: base.filter((t) => t.dueDate === today && t.status !== "done").length,
      upcoming: base.filter((t) => t.dueDate && t.dueDate >= today && t.status !== "done").length,
      overdue: base.filter((t) => t.dueDate && t.dueDate < today && t.status !== "done").length,
      done: base.filter((t) => t.status === "done").length,
    };
  }, [initialTasks, today, projectIdFilter]);

  return (
    <div className="space-y-4">
      {showHeader && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {([
              ["all", "Todas"],
              ["today", "Hoje"],
              ["upcoming", "Próximas"],
              ["overdue", "Atrasadas"],
              ["done", "Concluídas"],
            ] as const).map(([k, label]) => (
              <button key={k} onClick={() => setView(k)}
                className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", view === k ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground hover:text-foreground")}>
                {label} <span className="ml-1 opacity-70">{counts[k]}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tarefas..." className="pl-9" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={priority} onValueChange={(v) => v && setPriority(v)}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="Prioridade" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas prioridades</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="low">Baixa</SelectItem>
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={(v) => v && setCategory(v)}>
                <SelectTrigger className="w-[160px]"><SelectValue placeholder="Categoria" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas categorias</SelectItem>
                  {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => v && setSort(v)}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Ordenar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="due">Por prazo</SelectItem>
                  <SelectItem value="priority">Por prioridade</SelectItem>
                  <SelectItem value="created">Mais recentes</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex rounded-lg border p-0.5">
                <Button type="button" variant={mode === "list" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("list")} aria-label="Lista"><ListTodo className="size-4" /></Button>
                <Button type="button" variant={mode === "kanban" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("kanban")} aria-label="Kanban"><LayoutGrid className="size-4" /></Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Nenhuma tarefa encontrada para este filtro.</div>
      ) : mode === "kanban" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {(["todo", "doing", "done"] as const).map((col) => (
            <div key={col} className="rounded-xl border bg-muted/20 p-3">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-medium">{statusLabel[col]}</h3>
                <span className="text-xs text-muted-foreground">{filtered.filter((t) => t.status === col).length}</span>
              </div>
              <div className="space-y-2 min-h-[60px]">
                {filtered.filter((t) => t.status === col).map((task) => (
                  <div key={task.id} className="rounded-lg border bg-card p-3 shadow-sm">
                    <div className="flex items-start gap-2">
                      <button disabled={pending} onClick={() => startTransition(async () => { await toggleTaskStatusAction(task.id); })} className="mt-0.5 text-muted-foreground hover:text-primary">
                        {task.status === "done" ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={cn("text-sm font-medium", task.status === "done" && "line-through text-muted-foreground")}>{task.title}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Badge variant="secondary" className={cn("border-0 text-[10px]", priorityClass[task.priority])}>{priorityLabel[task.priority]}</Badge>
                          {task.categoryName && <Badge variant="outline" className="text-[10px]">{task.categoryName}</Badge>}
                        </div>
                        {task.dueDate && <p className="mt-2 text-[11px] text-muted-foreground inline-flex items-center gap-1"><Calendar className="size-3" />{formatDateBR(task.dueDate)}{task.dueTime ? ` ${task.dueTime}` : ""}</p>}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <Select value={task.status} onValueChange={(v) => v && startTransition(async () => { await setTaskStatusAction(task.id, v as "todo"|"doing"|"done"); })}>
                        <SelectTrigger className="h-7 w-[130px] text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todo">Pendente</SelectItem>
                          <SelectItem value="doing">Em andamento</SelectItem>
                          <SelectItem value="done">Concluída</SelectItem>
                        </SelectContent>
                      </Select>
                      <TaskEditDialog task={task} categories={categories} projects={projects} subitems={subsByTask.get(task.id) ?? []} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-xl border bg-card">
          {filtered.map((task) => {
            const done = task.status === "done";
            const taskSubs = subsByTask.get(task.id) ?? [];
            const isOpen = expanded === task.id;
            return (
              <li key={task.id} className="p-4">
                <div className="flex items-start gap-3">
                  <button type="button" disabled={pending} onClick={() => startTransition(async () => { await toggleTaskStatusAction(task.id); })}
                    className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-primary" aria-label={done ? "Marcar como pendente" : "Marcar como concluída"}>
                    {done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={cn("text-sm font-medium", done && "text-muted-foreground line-through")}>{task.title}</p>
                      <Badge variant="secondary" className={cn("border-0 text-[10px]", priorityClass[task.priority])}>{priorityLabel[task.priority]}</Badge>
                      <Badge variant="outline" className="text-[10px]">{statusLabel[task.status]}</Badge>
                      {task.categoryName && <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"><span className="size-2 rounded-full" style={{ backgroundColor: task.categoryColor ?? "#64748b" }} />{task.categoryName}</span>}
                      {task.projectName && <span className="text-[10px] text-muted-foreground">• {task.projectName}</span>}
                      {task.recurrence !== "none" && <span className="text-[10px] text-muted-foreground">↻ {task.recurrence === "daily" ? "diária" : task.recurrence === "weekly" ? "semanal" : "mensal"}</span>}
                    </div>
                    {task.description ? <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{task.description}</p> : null}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {task.dueDate && <span className={cn("inline-flex items-center gap-1", !done && task.dueDate < today && "text-rose-600 dark:text-rose-400")}><Calendar className="size-3.5" />{formatDateBR(task.dueDate)}{task.dueTime ? ` ${task.dueTime}` : ""}</span>}
                      {task.subitemsTotal > 0 && <span className="inline-flex items-center gap-1"><CheckCircle2 className="size-3.5" />{task.subitemsDone}/{task.subitemsTotal} subtarefas</span>}
                      {task.reminderAt && <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />Lembrete</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button type="button" variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={() => setExpanded(isOpen ? null : task.id)} aria-label="Subtarefas">
                      {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                    </Button>
                    <TaskEditDialog task={task} categories={categories} projects={projects} subitems={taskSubs} />
                    <Button type="button" variant="ghost" size="icon" disabled={pending}
                      onClick={() => { if (confirm("Excluir esta tarefa?")) startTransition(async () => { await deleteTaskAction(task.id); }); }}
                      className="size-8 text-muted-foreground hover:text-destructive" aria-label="Excluir tarefa">
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                {isOpen && (
                  <div className="mt-3 ml-8 space-y-2 rounded-lg bg-muted/30 p-3">
                    <p className="text-xs font-medium text-muted-foreground">Subtarefas / checklist</p>
                    {taskSubs.map((s) => (
                      <div key={s.id} className="flex items-center gap-2">
                        <button disabled={pending} onClick={() => startTransition(async () => { await toggleSubitemAction(s.id); })} className="text-muted-foreground hover:text-primary">
                          {s.done ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}
                        </button>
                        <span className={cn("flex-1 text-sm", s.done && "line-through text-muted-foreground")}>{s.title}</span>
                        <button disabled={pending} onClick={() => startTransition(async () => { await deleteSubitemAction(s.id); })} className="text-muted-foreground hover:text-destructive" aria-label="Remover"><Trash2 className="size-3.5" /></button>
                      </div>
                    ))}
                    <SubitemForm taskId={task.id} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function SubitemForm({ taskId }: { taskId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <form action={(fd) => { fd.set("taskId", taskId); startTransition(async () => { await addSubitemAction(fd); (document.getElementById(`sub-${taskId}`) as HTMLFormElement|null)?.reset(); }); }} id={`sub-${taskId}`} className="flex gap-2 pt-1">
      <Input name="title" placeholder="Adicionar item..." className="h-8 text-sm" required maxLength={160} />
      <Button type="submit" size="sm" variant="secondary" disabled={pending} className="h-8"><Plus className="size-3.5" /></Button>
    </form>
  );
}

function TaskEditDialog({ task, categories, projects, subitems }: { task: TaskRow; categories: Option[]; projects: Option[]; subitems: Subitem[] }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [priority, setPriority] = useState(task.priority);
  const [status, setStatus] = useState(task.status);
  const [recurrence, setRecurrence] = useState(task.recurrence);
  const [categoryId, setCategoryId] = useState(task.categoryId ?? "none");
  const [projectId, setProjectId] = useState(task.projectId ?? "none");

  function onSubmit(formData: FormData) {
    setError(null);
    formData.set("id", task.id);
    formData.set("priority", priority);
    formData.set("status", status);
    formData.set("recurrence", recurrence);
    formData.set("categoryId", categoryId === "none" ? "" : categoryId);
    formData.set("projectId", projectId === "none" ? "" : projectId);
    startTransition(async () => {
      const res = await updateTaskAction(formData);
      if (!res.ok) { setError(res.error); return; }
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label="Editar"><Pencil className="size-4" /></Button>} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>Editar tarefa</DialogTitle></DialogHeader>
        <form action={onSubmit} className="space-y-4">
          <div className="space-y-2"><Label>Título *</Label><Input name="title" defaultValue={task.title} required maxLength={160} /></div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={task.description ?? ""} rows={3} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Data</Label><Input name="dueDate" type="date" defaultValue={task.dueDate ?? ""} /></div>
            <div className="space-y-2"><Label>Horário</Label><Input name="dueTime" type="time" defaultValue={task.dueTime ?? ""} /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Prioridade</Label>
              <Select value={priority} onValueChange={(v) => v && setPriority(v as typeof priority)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="low">Baixa</SelectItem><SelectItem value="medium">Média</SelectItem><SelectItem value="high">Alta</SelectItem><SelectItem value="urgent">Urgente</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={status} onValueChange={(v) => v && setStatus(v as typeof status)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="todo">Pendente</SelectItem><SelectItem value="doing">Em andamento</SelectItem><SelectItem value="done">Concluída</SelectItem></SelectContent></Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Categoria</Label>
              <Select value={categoryId} onValueChange={(v) => v && setCategoryId(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">Sem categoria</SelectItem>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Projeto</Label>
              <Select value={projectId} onValueChange={(v) => v && setProjectId(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">Sem projeto</SelectItem>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Recorrência</Label>
              <Select value={recurrence} onValueChange={(v) => v && setRecurrence(v as typeof recurrence)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="none">Não se repete</SelectItem><SelectItem value="daily">Diária</SelectItem><SelectItem value="weekly">Semanal</SelectItem><SelectItem value="monthly">Mensal</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-2"><Label>Lembrete</Label><Input name="reminderAt" type="datetime-local" defaultValue={task.reminderAt ?? ""} /></div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar alterações"}</Button>
          </div>
        </form>
        <div className="border-t pt-4">
          <p className="mb-2 text-sm font-medium">Subtarefas</p>
          <div className="space-y-2">
            {subitems.map((s) => <div key={s.id} className="flex items-center gap-2 text-sm"><span className={s.done ? "line-through text-muted-foreground" : ""}>{s.title}</span></div>)}
            {subitems.length === 0 && <p className="text-xs text-muted-foreground">Sem subtarefas. Use a lista para adicionar.</p>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
