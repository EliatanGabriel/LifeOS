"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Trash2, CheckCircle2, Circle, Plus, X, History, FolderKanban, Target, MapPin, Timer, Repeat, Bell, ListChecks, CalendarDays, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateBR } from "@/lib/utils";
import { formatDuration } from "@/features/focus/format";
import { updateTaskAction, deleteTaskAction, setTaskStatusAction, addSubitemAction, toggleSubitemAction, deleteSubitemAction, updateSubitemAction, getTaskExtrasAction, type TaskExtras } from "../actions";
import type { TaskRow } from "../queries";

type Option = { id: string; name: string };
type Subitem = { id: string; taskId: string; title: string; done: boolean };

const PRIORITY_LABEL = { low: "Baixa", medium: "Média", high: "Alta", urgent: "Urgente" } as const;
const STATUS_LABEL = { todo: "Pendente", doing: "Em andamento", done: "Concluída" } as const;
const RECURRENCE_LABEL: Record<string, string> = { none: "Não se repete", daily: "Diária", weekly: "Semanal", monthly: "Mensal", custom: "Personalizada" };
const ACTIVITY_LABEL: Record<string, string> = { "task.created": "Tarefa criada", "task.updated": "Tarefa atualizada", "task.completed": "Concluída", "task.reopened": "Reaberta", "task.deleted": "Excluída" };

export function TaskDetailDialog({
  task, categories, projects, goals = [], areas = [], subitems, open, onOpenChange,
}: { task: TaskRow; categories: Option[]; projects: Option[]; goals?: Option[]; areas?: Option[]; subitems: Subitem[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [priority, setPriority] = useState(task.priority);
  const [status, setStatus] = useState(task.status);
  const [recurrence, setRecurrence] = useState(task.recurrence);
  const [categoryId, setCategoryId] = useState(task.categoryId ?? "none");
  const [projectId, setProjectId] = useState(task.projectId ?? "none");
  const [goalId, setGoalId] = useState(task.goalId ?? "none");
  const [areaId, setAreaId] = useState(task.areaId ?? "none");
  const [extras, setExtras] = useState<TaskExtras | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function loadExtras() { setExtras(null); startTransition(async () => { setExtras(await getTaskExtrasAction(task.id)); }); }



  function onSubmit(formData: FormData) {
    setError(null);
    formData.set("id", task.id);
    formData.set("priority", priority);
    formData.set("status", status);
    formData.set("recurrence", recurrence);
    formData.set("categoryId", categoryId === "none" ? "" : categoryId);
    formData.set("projectId", projectId === "none" ? "" : projectId);
    formData.set("goalId", goalId === "none" ? "" : goalId);
    formData.set("areaId", areaId === "none" ? "" : areaId);
    if (recurrence !== "custom") formData.set("recurrenceIntervalDays", "");
    startTransition(async () => { const res = await updateTaskAction(formData); if (!res.ok) { setError(res.error); return; } onOpenChange(false); });
  }

  const done = task.status === "done";
  const taskSubs = subitems;
  const subDone = taskSubs.filter((s) => s.done).length;
  const projectName = projects.find((p) => p.id === (projectId === "none" ? task.projectId : projectId))?.name ?? task.projectName ?? null;
  const goalName = goals.find((g) => g.id === (goalId === "none" ? task.goalId : goalId))?.name ?? null;
  const areaName = areas.find((a) => a.id === (areaId === "none" ? task.areaId : areaId))?.name ?? null;
  const categoryName = categories.find((c) => c.id === (categoryId === "none" ? task.categoryId : categoryId))?.name ?? task.categoryName ?? null;

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (o) { setConfirmDelete(false); loadExtras(); } }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            <button disabled={pending} onClick={() => startTransition(async () => { await setTaskStatusAction(task.id, done ? "todo" : "done"); loadExtras(); })} className="shrink-0 text-muted-foreground hover:text-primary" aria-label={done ? "Reabrir" : "Concluir"}>
              {done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5" />}
            </button>
            <span className={done ? "text-muted-foreground line-through" : ""}>{task.title}</span>
          </DialogTitle>
        </DialogHeader>

        {/* informações complementares */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" className="text-[10px]">{STATUS_LABEL[task.status]}</Badge>
          <Badge variant="outline" className="text-[10px]">{PRIORITY_LABEL[task.priority]}</Badge>
          {categoryName ? <Badge variant="outline" className="text-[10px]">{categoryName}</Badge> : null}
          {projectName ? <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><FolderKanban className="size-3" />{projectName}</span> : null}
          {goalName ? <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Target className="size-3" />{goalName}</span> : null}
          {areaName ? <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin className="size-3" />{areaName}</span> : null}
          {task.recurrence !== "none" ? <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Repeat className="size-3" />{RECURRENCE_LABEL[task.recurrence]}{task.recurrence === "custom" ? ` (${task.recurrenceIntervalDays ?? 1}d)` : ""}</span> : null}
        </div>

        {/* concluir / reabrir */}
        <div className="flex flex-wrap gap-2">
          {done ? (
            <Button variant="outline" size="sm" disabled={pending} onClick={() => startTransition(async () => { await setTaskStatusAction(task.id, "todo"); loadExtras(); })}><Circle className="size-4" /> Reabrir</Button>
          ) : (
            <Button variant="outline" size="sm" disabled={pending} onClick={() => startTransition(async () => { await setTaskStatusAction(task.id, "done"); loadExtras(); })}><CheckCircle2 className="size-4" /> Concluir</Button>
          )}
          <Link href={`/tasks/${task.id}`} className="inline-flex items-center rounded-md border px-3 py-1.5 text-xs hover:bg-muted">Página completa</Link>
        </div>

        {/* edição */}
        <form action={onSubmit} className="space-y-4 rounded-lg border p-3">
          <div className="space-y-2"><Label>Título *</Label><Input name="title" defaultValue={task.title} required maxLength={160} /></div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={task.description ?? ""} rows={3} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Data</Label><Input name="dueDate" type="date" defaultValue={task.dueDate ?? ""} /></div>
            <div className="space-y-2"><Label>Horário</Label><Input name="dueTime" type="time" defaultValue={task.dueTime ?? ""} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Prioridade</Label><Select value={priority} onValueChange={(v) => v && setPriority(v as typeof priority)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="low">Baixa</SelectItem><SelectItem value="medium">Média</SelectItem><SelectItem value="high">Alta</SelectItem><SelectItem value="urgent">Urgente</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Status</Label><Select value={status} onValueChange={(v) => v && setStatus(v as typeof status)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todo">Pendente</SelectItem><SelectItem value="doing">Em andamento</SelectItem><SelectItem value="done">Concluída</SelectItem></SelectContent></Select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Categoria</Label><Select value={categoryId} onValueChange={(v) => v && setCategoryId(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sem categoria</SelectItem>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Projeto</Label><Select value={projectId} onValueChange={(v) => v && setProjectId(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sem projeto</SelectItem>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Meta vinculada</Label><Select value={goalId} onValueChange={(v) => v && setGoalId(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sem meta</SelectItem>{goals.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Área da vida</Label><Select value={areaId} onValueChange={(v) => v && setAreaId(v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sem área</SelectItem>{areas.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Recorrência</Label><Select value={recurrence} onValueChange={(v) => v && setRecurrence(v as typeof recurrence)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Não se repete</SelectItem><SelectItem value="daily">Diária</SelectItem><SelectItem value="weekly">Semanal</SelectItem><SelectItem value="monthly">Mensal</SelectItem><SelectItem value="custom">Personalizada</SelectItem></SelectContent></Select></div>
            {recurrence === "custom" ? <div className="space-y-2"><Label>Repetir a cada (dias)</Label><Input name="recurrenceIntervalDays" type="number" min={1} step={1} defaultValue={task.recurrenceIntervalDays ?? 1} /></div> : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label><span className="inline-flex items-center gap-1"><Bell className="size-3.5" /> Lembrete</span></Label><Input name="reminderAt" type="datetime-local" defaultValue={task.reminderAt ? toLocalInput(task.reminderAt) : ""} /></div>
            <div className="space-y-2"><Label><span className="inline-flex items-center gap-1"><Timer className="size-3.5" /> Estimativa (min)</span></Label><Input name="estimateMinutes" type="number" min={0} step={5} defaultValue={task.estimateMinutes ?? ""} /></div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex justify-end gap-2"><Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar alterações"}</Button></div>
        </form>

        {/* subtarefas / checklist */}
        <div className="space-y-2 rounded-lg border p-3">
          <p className="flex items-center gap-1.5 text-sm font-medium"><ListChecks className="size-4" /> Subtarefas / checklist{taskSubs.length > 0 ? ` · ${subDone}/${taskSubs.length}` : ""}</p>
          {taskSubs.length > 0 ? (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((subDone / taskSubs.length) * 100)}%` }} /></div>
          ) : null}
          <div className="space-y-1.5">
            {taskSubs.map((s) => <SubitemRow key={s.id} item={s} pending={pending} onToggle={() => startTransition(async () => { await toggleSubitemAction(s.id); loadExtras(); })} onDelete={() => startTransition(async () => { await deleteSubitemAction(s.id); loadExtras(); })} onEdit={(title) => startTransition(async () => { const fd = new FormData(); fd.set("id", s.id); fd.set("title", title); await updateSubitemAction(fd); loadExtras(); })} />)}
            {taskSubs.length === 0 ? <p className="text-xs text-muted-foreground">Sem subtarefas.</p> : null}
          </div>
          <form className="flex gap-2 pt-1" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(); fd.set("taskId", task.id); fd.set("title", (e.currentTarget.elements.namedItem("title") as HTMLInputElement).value); (e.currentTarget as HTMLFormElement).reset(); startTransition(async () => { await addSubitemAction(fd); loadExtras(); }); }}>
            <Input name="title" placeholder="Adicionar subtarefa..." className="h-8 text-sm" required maxLength={160} />
            <Button type="submit" size="sm" variant="secondary" disabled={pending} className="h-8"><Plus className="size-3.5" /></Button>
          </form>
        </div>

        {/* tempo + histórico */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-lg border p-3">
            <p className="flex items-center gap-1.5 text-sm font-medium"><Timer className="size-4" /> Tempo</p>
            <p className="text-xs text-muted-foreground">Estimativa: {task.estimateMinutes ? `${task.estimateMinutes} min` : "—"} · Registrado: {formatDuration(extras?.timeSpentSec ?? 0)}</p>
            {extras?.timeEntries.length ? <p className="text-[11px] text-muted-foreground">{extras.timeEntries.length} registro(s)</p> : <p className="text-[11px] text-muted-foreground">Sem registros. Use o módulo Foco.</p>}
            <Link href="/focus" className="text-xs text-primary hover:underline">Registrar tempo</Link>
          </div>
          <div className="space-y-1.5 rounded-lg border p-3">
            <p className="flex items-center gap-1.5 text-sm font-medium"><History className="size-4" /> Histórico</p>
            {!extras ? <p className="text-xs text-muted-foreground">Carregando...</p> : extras.history.length === 0 ? <p className="text-xs text-muted-foreground">Sem alterações registradas.</p> : (
              <ul className="max-h-32 space-y-1 overflow-auto">
                {extras.history.map((h) => <li key={h.id} className="text-[11px] text-muted-foreground"><span className="text-foreground">{ACTIVITY_LABEL[h.type] ?? h.type}</span> · {formatDateBR(h.createdAt.slice(0, 10))} {h.createdAt.slice(11, 16)}</li>)}
              </ul>
            )}
          </div>
        </div>

        {/* excluir com confirmação */}
        <div className="flex items-center justify-between border-t pt-3">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Excluir esta tarefa?</span>
              <Button variant="destructive" size="sm" disabled={pending} onClick={() => startTransition(async () => { await deleteTaskAction(task.id); onOpenChange(false); })}>Confirmar</Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Cancelar</Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" /> Excluir</Button>
          )}
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><CalendarDays className="size-3" /> Criada {formatDateBR(task.createdAt.slice(0, 10))}{task.completedAt ? ` · concluída ${formatDateBR(task.completedAt.slice(0, 10))}` : ""}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SubitemRow({ item, pending, onToggle, onDelete, onEdit }: { item: Subitem; pending: boolean; onToggle: () => void; onDelete: () => void; onEdit: (title: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(item.title);
  return (
    <div className="flex items-center gap-2">
      <button disabled={pending} onClick={onToggle} className="shrink-0 text-muted-foreground hover:text-primary">{item.done ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}</button>
      {editing ? (
        <Input value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (val.trim()) { onEdit(val.trim()); setEditing(false); } } }} className="h-8 flex-1 text-sm" autoFocus />
      ) : (
        <span className={`flex-1 text-sm ${item.done ? "line-through text-muted-foreground" : ""}`}>{item.title}</span>
      )}
      <button disabled={pending} onClick={() => { if (editing) { if (val.trim()) onEdit(val.trim()); } setEditing(!editing); }} className="text-muted-foreground hover:text-foreground" aria-label="Editar"><Pencil className="size-3.5" /></button>
      <button disabled={pending} onClick={onDelete} className="text-muted-foreground hover:text-destructive" aria-label="Remover"><X className="size-3.5" /></button>
    </div>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

