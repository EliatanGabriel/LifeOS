"use client";

import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, Circle, Clock, ListTodo, LayoutGrid, CalendarDays, Calendar, Search, X, Trash2, Plus, Flag, FolderKanban, Target, MapPin, Repeat, Timer, ListChecks } from "lucide-react";
import { cn, todayISO, formatDateBR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarClient } from "@/features/calendar/components/calendar-client";
import { setTaskStatusAction, deleteTaskAction, addSubitemAction, toggleSubitemAction, deleteSubitemAction } from "../actions";
import type { TaskRow } from "../queries";
import { TaskDetailDialog } from "./task-detail-dialog";
import { filterTasks, groupTasks, addDaysISO, type TaskFilterState } from "../filter";
import { Pagination, paginate, totalPages } from "@/components/shared/pagination";

type Subitem = { id: string; taskId: string; title: string; done: boolean };
type Option = { id: string; name: string; color?: string };
type View = "all" | "today" | "upcoming" | "overdue" | "done" | "no-date";
type Mode = "list" | "kanban" | "calendar";

const priorityLabel = { low: "Baixa", medium: "Média", high: "Alta", urgent: "Urgente" } as const;
const statusLabel = { todo: "Pendente", doing: "Em andamento", done: "Concluída" } as const;
const priorityClass = {
  low: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
  medium: "bg-blue-500/10 text-blue-600 dark:text-blue-300",
  high: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
  urgent: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
} as const;
const recurrenceLabel: Record<string, string> = { daily: "diária", weekly: "semanal", monthly: "mensal", custom: "personalizada" };

export function TasksClient({
  initialTasks,
  categories,
  projects,
  subitems,
  initialView = "all",
  showHeader = true,
  projectIdFilter,
  goals = [],
  areas = [],
}: {
  initialTasks: TaskRow[];
  categories: Option[];
  projects: Option[];
  subitems: Subitem[];
  initialView?: View;
  showHeader?: boolean;
  projectIdFilter?: string;
  goals?: Option[];
  areas?: Option[];
}) {
  const [view, setView] = useState<View>(initialView);
  const [mode, setMode] = useState<Mode>("list");
  const [q, setQ] = useState("");
  const [priority, setPriority] = useState("all");
  const [category, setCategory] = useState("all");
  const [project, setProject] = useState("all");
  const [goal, setGoal] = useState("all");
  const [area, setArea] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("due");
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const today = todayISO();
  const tomorrow = addDaysISO(today, 1);

  const subsByTask = useMemo(() => {
    const m = new Map<string, Subitem[]>();
    for (const s of subitems) { const arr = m.get(s.taskId) ?? []; arr.push(s); m.set(s.taskId, arr); }
    return m;
  }, [subitems]);

  const filtered = useMemo(() => {
    const f: TaskFilterState = { q, view, priority, category, project, goal, area, status, sort };
    return filterTasks(initialTasks, f, today, projectIdFilter);
  }, [initialTasks, view, q, priority, category, project, goal, area, status, sort, today, projectIdFilter]);

  const counts = useMemo(() => {
    const base = projectIdFilter ? initialTasks.filter((t) => t.projectId === projectIdFilter) : initialTasks;
    return {
      all: base.length,
      today: base.filter((t) => t.dueDate === today && t.status !== "done").length,
      upcoming: base.filter((t) => t.dueDate && t.dueDate >= today && t.status !== "done").length,
      overdue: base.filter((t) => t.dueDate && t.dueDate < today && t.status !== "done").length,
      done: base.filter((t) => t.status === "done").length,
      "no-date": base.filter((t) => !t.dueDate).length,
    };
  }, [initialTasks, today, projectIdFilter]);

  const activeFilters = [priority !== "all", category !== "all", project !== "all", goal !== "all", area !== "all", status !== "all", view !== "all", q.trim().length > 0].filter(Boolean).length;
  function clearAll() { setPage(1); setPriority("all"); setCategory("all"); setProject("all"); setGoal("all"); setArea("all"); setStatus("all"); setView("all"); setQ(""); setSort("due"); }

  // LISTA agrupada + paginação (carga adequada quando há muitas tarefas)
  const pages = totalPages(filtered.length, PAGE_SIZE);
  const pageSafe = Math.min(page, pages);
  const groups = useMemo(() => (mode !== "list" ? null : groupTasks(paginate(filtered, pageSafe, PAGE_SIZE), today, tomorrow)), [filtered, mode, today, tomorrow, pageSafe]);

  // KANBAN drag-and-drop nativo
  const [dragId, setDragId] = useState<string | null>(null);
  function onDropColumn(col: "todo" | "doing" | "done") {
    const id = dragId; setDragId(null);
    if (!id) return;
    const task = initialTasks.find((t) => t.id === id);
    if (!task || task.status === col) return;
    startTransition(async () => { await setTaskStatusAction(id, col); });
  }

  const openTask = openTaskId ? initialTasks.find((t) => t.id === openTaskId) ?? null : null;

  return (
    <div className="space-y-4">
      {showHeader && (
        <div className="space-y-3">
          {/* filtros rápidos */}
          <div className="flex flex-wrap gap-2">
            {([["all", "Todas"], ["today", "Hoje"], ["upcoming", "Próximas"], ["overdue", "Atrasadas"], ["done", "Concluídas"], ["no-date", "Sem data"]] as const).map(([k, label]) => (
              <button key={k} onClick={() => setView(k)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", view === k ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground hover:text-foreground")}>
                {label} <span className="ml-1 opacity-70">{counts[k]}</span>
              </button>
            ))}
          </div>
          {/* busca + filtros */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tarefas..." className="pl-9" /></div>
            <div className="flex flex-wrap gap-2">
              <FilterSelect value={priority} onChange={setPriority} placeholder="Prioridade" width="w-[130px]" options={[{ v: "urgent", l: "Urgente" }, { v: "high", l: "Alta" }, { v: "medium", l: "Média" }, { v: "low", l: "Baixa" }]} allLabel="Toda prioridade" />
              <FilterSelect value={status} onChange={setStatus} placeholder="Status" width="w-[130px]" options={[{ v: "todo", l: "Pendente" }, { v: "doing", l: "Em andamento" }, { v: "done", l: "Concluída" }]} allLabel="Todo status" />
              <FilterSelect value={category} onChange={setCategory} placeholder="Categoria" width="w-[140px]" options={categories.map((c) => ({ v: c.id, l: c.name }))} allLabel="Toda categoria" />
              <FilterSelect value={project} onChange={setProject} placeholder="Projeto" width="w-[140px]" options={projects.map((p) => ({ v: p.id, l: p.name }))} allLabel="Todo projeto" />
              <FilterSelect value={goal} onChange={setGoal} placeholder="Meta" width="w-[130px]" options={goals.map((g) => ({ v: g.id, l: g.name }))} allLabel="Toda meta" />
              <FilterSelect value={area} onChange={setArea} placeholder="Área" width="w-[130px]" options={areas.map((a) => ({ v: a.id, l: a.name }))} allLabel="Toda área" />
              <Select value={sort} onValueChange={(v) => v && setSort(v)}><SelectTrigger className="w-[140px]"><SelectValue placeholder="Ordenar" /></SelectTrigger><SelectContent><SelectItem value="due">Por data</SelectItem><SelectItem value="priority">Por prioridade</SelectItem><SelectItem value="created">Por criação</SelectItem><SelectItem value="name">Por nome</SelectItem></SelectContent></Select>
              {/* toggle de visualização */}
              <div className="flex rounded-lg border p-0.5">
                <Button type="button" variant={mode === "list" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("list")} aria-label="Lista"><ListTodo className="size-4" /></Button>
                <Button type="button" variant={mode === "kanban" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("kanban")} aria-label="Kanban"><LayoutGrid className="size-4" /></Button>
                <Button type="button" variant={mode === "calendar" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("calendar")} aria-label="Calendário"><CalendarDays className="size-4" /></Button>
              </div>
            </div>
          </div>
          {activeFilters > 0 ? <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">{activeFilters} filtro(s)</span><Button variant="ghost" size="sm" className="h-7" onClick={clearAll}><X className="size-3.5" /> Limpar todos</Button></div> : null}
        </div>
      )}

      {/* toggle quando showHeader=false */}
      {!showHeader && (
        <div className="flex justify-end">
          <div className="flex rounded-lg border p-0.5">
            <Button type="button" variant={mode === "list" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("list")} aria-label="Lista"><ListTodo className="size-4" /></Button>
            <Button type="button" variant={mode === "kanban" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("kanban")} aria-label="Kanban"><LayoutGrid className="size-4" /></Button>
            <Button type="button" variant={mode === "calendar" ? "secondary" : "ghost"} size="icon" className="size-8" onClick={() => setMode("calendar")} aria-label="Calendário"><CalendarDays className="size-4" /></Button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState />
      ) : mode === "calendar" ? (
        <CalendarClient
          events={[]}
          tasks={filtered.map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate, dueTime: t.dueTime, status: t.status, priority: t.priority, projectName: t.projectName }))}
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          journal={[]}
        />
      ) : mode === "kanban" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {(["todo", "doing", "done"] as const).map((col) => (
            <div
              key={col}
              className={cn("rounded-xl border bg-muted/20 p-3 transition-colors", dragId && "ring-1 ring-primary/30")}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDropColumn(col)}
            >
              <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-medium">{statusLabel[col]}</h3><span className="text-xs text-muted-foreground">{filtered.filter((t) => t.status === col).length}</span></div>
              <div className="space-y-2 min-h-[60px]">
                {filtered.filter((t) => t.status === col).map((task) => (
                  <KanbanCard key={task.id} task={task} pending={pending} categories={categories} projects={projects} goals={goals} areas={areas} subitems={subsByTask.get(task.id) ?? []} onOpen={() => setOpenTaskId(task.id)} onDragStart={() => setDragId(task.id)} onDragEnd={() => setDragId(null)} onSetStatus={(s) => startTransition(async () => { await setTaskStatusAction(task.id, s); })} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {(groups ?? []).map((g) => (
            <section key={g.key}>
              <h3 className={cn("mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide", g.key === "overdue" ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground")}>{g.label} <span className="text-muted-foreground/60">{g.items.length}</span></h3>
              <ul className="divide-y divide-border rounded-xl border bg-card">
                {g.items.map((task) => (
                  <TaskRowItem key={task.id} task={task} today={today} pending={pending} expanded={expanded === task.id} taskSubs={subsByTask.get(task.id) ?? []} categories={categories} projects={projects} goals={goals} areas={areas}
                    onToggleExpand={() => setExpanded(expanded === task.id ? null : task.id)} onOpen={() => setOpenTaskId(task.id)}
                    onToggle={() => startTransition(async () => { await setTaskStatusAction(task.id, task.status === "done" ? "todo" : "done"); })}
                    onDelete={() => { if (confirm("Excluir esta tarefa?")) startTransition(async () => { await deleteTaskAction(task.id); }); }}
                    onToggleSub={(id) => startTransition(async () => { await toggleSubitemAction(id); })}
                    onDeleteSub={(id) => startTransition(async () => { await deleteSubitemAction(id); })}
                    onAddSub={(taskId, title) => startTransition(async () => { const fd = new FormData(); fd.set("taskId", taskId); fd.set("title", title); await addSubitemAction(fd); })}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {mode === "list" && filtered.length > PAGE_SIZE ? <Pagination page={pageSafe} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} /> : null}

      {openTask ? (
        <TaskDetailDialog
          task={openTask}
          categories={categories}
          projects={projects}
          goals={goals}
          areas={areas}
          subitems={subsByTask.get(openTask.id) ?? []}
          open={openTaskId !== null}
          onOpenChange={(o) => setOpenTaskId(o ? openTask.id : null)}
        />
      ) : null}
    </div>
  );
}

function FilterSelect({ value, onChange, placeholder, width, options, allLabel }: { value: string; onChange: (v: string) => void; placeholder: string; width: string; options: { v: string; l: string }[]; allLabel: string }) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger className={width}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent><SelectItem value="all">{allLabel}</SelectItem>{options.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function EmptyState() {
  return <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Nenhuma tarefa encontrada para este filtro.</div>;
}

function TaskRowItem(props: {
  task: TaskRow; today: string; pending: boolean; expanded: boolean; taskSubs: Subitem[];
  categories: Option[]; projects: Option[]; goals: Option[]; areas: Option[];
  onToggleExpand: () => void; onOpen: () => void; onToggle: () => void; onDelete: () => void;
  onToggleSub: (id: string) => void; onDeleteSub: (id: string) => void; onAddSub: (taskId: string, title: string) => void;
}) {
  const { task, today, pending, expanded, taskSubs } = props;
  const done = task.status === "done";
  const subDone = taskSubs.filter((s) => s.done).length;
  const categoryName = task.categoryName ?? props.categories.find((c) => c.id === task.categoryId)?.name ?? null;
  const projectName = task.projectName ?? props.projects.find((p) => p.id === task.projectId)?.name ?? null;
  const goalName = props.goals.find((g) => g.id === task.goalId)?.name ?? null;
  const areaName = props.areas.find((a) => a.id === task.areaId)?.name ?? null;
  return (
    <li className="group p-3.5 transition-colors hover:bg-muted/30">
      <div className="flex items-start gap-3">
        <button type="button" disabled={pending} onClick={props.onToggle} className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-primary" aria-label={done ? "Marcar como pendente" : "Marcar como concluída"}>
          {done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={props.onOpen} className={cn("text-left text-sm font-medium hover:underline", done && "text-muted-foreground line-through")}>{task.title}</button>
            <Badge variant="secondary" className={cn("border-0 text-[10px]", priorityClass[task.priority])}>{priorityLabel[task.priority]}</Badge>
            {task.status === "doing" ? <Badge variant="outline" className="text-[10px]">Em andamento</Badge> : null}
          </div>
          {task.description ? <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{task.description}</p> : null}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            {task.dueDate && <span className={cn("inline-flex items-center gap-1", !done && task.dueDate < today && "text-rose-600 dark:text-rose-400")}><Calendar className="size-3.5" />{formatDateBR(task.dueDate)}{task.dueTime ? ` ${task.dueTime}` : ""}</span>}
            {categoryName && <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ backgroundColor: task.categoryColor ?? "#64748b" }} />{categoryName}</span>}
            {projectName && <span className="inline-flex items-center gap-1"><FolderKanban className="size-3" />{projectName}</span>}
            {goalName && <span className="inline-flex items-center gap-1"><Target className="size-3" />{goalName}</span>}
            {areaName && <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{areaName}</span>}
            {task.recurrence !== "none" && <span className="inline-flex items-center gap-1"><Repeat className="size-3" />{recurrenceLabel[task.recurrence]}</span>}
            {task.estimateMinutes ? <span className="inline-flex items-center gap-1"><Timer className="size-3" />{task.estimateMinutes}min</span> : null}
            {task.reminderAt && <span className="inline-flex items-center gap-1"><Clock className="size-3" />Lembrete</span>}
            {taskSubs.length > 0 && <span className="inline-flex items-center gap-1"><ListChecks className="size-3" />{subDone}/{taskSubs.length}</span>}
          </div>
          {taskSubs.length > 0 ? <div className="mt-1.5 h-1 w-32 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((subDone / taskSubs.length) * 100)}%` }} /></div> : null}
        </div>
        <div className="flex shrink-0 items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
          <Button type="button" variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={props.onToggleExpand} aria-label="Subtarefas"><Flag className={cn("size-4", expanded && "text-primary")} /></Button>
          <Button type="button" variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={props.onOpen} aria-label="Detalhes"><ListTodo className="size-4" /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={pending} onClick={props.onDelete} className="size-8 text-muted-foreground hover:text-destructive" aria-label="Excluir tarefa"><Trash2 className="size-4" /></Button>
        </div>
      </div>
      {expanded && (
        <div className="mt-3 ml-8 space-y-2 rounded-lg bg-muted/30 p-3">
          <p className="text-xs font-medium text-muted-foreground">Subtarefas / checklist {taskSubs.length > 0 ? `· ${subDone}/${taskSubs.length}` : ""}</p>
          {taskSubs.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <button disabled={pending} onClick={() => props.onToggleSub(s.id)} className="text-muted-foreground hover:text-primary">{s.done ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}</button>
              <span className={cn("flex-1 text-sm", s.done && "line-through text-muted-foreground")}>{s.title}</span>
              <button disabled={pending} onClick={() => props.onDeleteSub(s.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remover"><Trash2 className="size-3.5" /></button>
            </div>
          ))}
          <SubitemAddForm taskId={task.id} onAdd={props.onAddSub} />
        </div>
      )}
    </li>
  );
}

function SubitemAddForm({ taskId, onAdd }: { taskId: string; onAdd: (taskId: string, title: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form className="flex gap-2 pt-1" onSubmit={(e) => { e.preventDefault(); const t = v.trim(); if (!t) return; onAdd(taskId, t); setV(""); }}>
      <Input value={v} onChange={(e) => setV(e.target.value)} placeholder="Adicionar item..." className="h-8 text-sm" maxLength={160} />
      <Button type="submit" size="sm" variant="secondary" className="h-8"><Plus className="size-3.5" /></Button>
    </form>
  );
}

function KanbanCard(props: { task: TaskRow; pending: boolean; categories: Option[]; projects: Option[]; goals: Option[]; areas: Option[]; subitems: Subitem[]; onOpen: () => void; onDragStart: () => void; onDragEnd: () => void; onSetStatus: (s: "todo" | "doing" | "done") => void }) {
  const { task, pending, subitems } = props;
  const subDone = subitems.filter((s) => s.done).length;
  const today = todayISO();
  return (
    <div draggable onDragStart={props.onDragStart} onDragEnd={props.onDragEnd} className={cn("cursor-grab rounded-lg border bg-card p-3 shadow-sm active:cursor-grabbing", task.status === "done" && "opacity-80")}>
      <div className="flex items-start gap-2">
        <button disabled={pending} onClick={() => props.onSetStatus(task.status === "done" ? "todo" : "done")} className="mt-0.5 text-muted-foreground hover:text-primary">{task.status === "done" ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}</button>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={props.onOpen} className={cn("text-left text-sm font-medium hover:underline", task.status === "done" && "line-through text-muted-foreground")}>{task.title}</button>
          <div className="mt-2 flex flex-wrap gap-1.5"><Badge variant="secondary" className={cn("border-0 text-[10px]", priorityClass[task.priority])}>{priorityLabel[task.priority]}</Badge>{task.categoryName && <Badge variant="outline" className="text-[10px]">{task.categoryName}</Badge>}</div>
          {task.dueDate && <p className={cn("mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground", task.status !== "done" && task.dueDate < today && "text-rose-600 dark:text-rose-400")}><Calendar className="size-3" />{formatDateBR(task.dueDate)}{task.dueTime ? ` ${task.dueTime}` : ""}</p>}
          {subitems.length > 0 && <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground"><ListChecks className="size-3" />{subDone}/{subitems.length}</p>}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Select value={task.status} onValueChange={(v) => v && props.onSetStatus(v as "todo" | "doing" | "done")}><SelectTrigger className="h-7 w-[120px] text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todo">Pendente</SelectItem><SelectItem value="doing">Em andamento</SelectItem><SelectItem value="done">Concluída</SelectItem></SelectContent></Select>
        <Button variant="ghost" size="icon" className="size-7 text-muted-foreground" onClick={props.onOpen} aria-label="Detalhes"><ListTodo className="size-3.5" /></Button>
      </div>
    </div>
  );
}
