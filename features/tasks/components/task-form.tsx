"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createTaskAction } from "../actions";

type Option = { id: string; name: string };

export function TaskForm({
  categories,
  projects,
  goals = [],
  areas = [],
  defaultDueDate,
  defaultProjectId,
  defaultGoalId,
  defaultAreaId,
  compact,
}: {
  categories: Option[];
  projects: Option[];
  goals?: Option[];
  areas?: Option[];
  defaultDueDate?: string;
  defaultProjectId?: string;
  defaultGoalId?: string;
  defaultAreaId?: string;
  compact?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(!compact);
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("todo");
  const [recurrence, setRecurrence] = useState("none");
  const [categoryId, setCategoryId] = useState("none");
  const [projectId, setProjectId] = useState(defaultProjectId ?? "none");
  const [goalId, setGoalId] = useState(defaultGoalId ?? "none");
  const [areaId, setAreaId] = useState(defaultAreaId ?? "none");

  function onSubmit(formData: FormData) {
    setError(null);
    formData.set("priority", priority);
    formData.set("status", status);
    formData.set("recurrence", recurrence);
    formData.set("categoryId", categoryId === "none" ? "" : categoryId);
    formData.set("projectId", projectId === "none" ? "" : projectId);
    formData.set("goalId", goalId === "none" ? "" : goalId);
    formData.set("areaId", areaId === "none" ? "" : areaId);
    startTransition(async () => {
      const result = await createTaskAction(formData);
      if (!result.ok) { setError(result.error); return; }
      const form = document.getElementById("task-create-form") as HTMLFormElement | null;
      form?.reset();
      setPriority("medium"); setStatus("todo"); setRecurrence("none"); setCategoryId("none");
      if (!defaultProjectId) setProjectId("none");
      if (!defaultGoalId) setGoalId("none");
      if (!defaultAreaId) setAreaId("none");
      if (compact) setOpen(false);
    });
  }

  if (compact && !open) {
    return (
      <Button onClick={() => setOpen(true)} className="w-full sm:w-auto">
        <Plus className="size-4" /> Nova tarefa
      </Button>
    );
  }

  return (
    <form id="task-create-form" action={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Título *</Label>
        <Input id="title" name="title" placeholder="Ex.: Pagar conta de luz" required maxLength={160} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea id="description" name="description" placeholder="Detalhes, contexto..." maxLength={2000} rows={3} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="dueDate">Data</Label>
          <Input id="dueDate" name="dueDate" type="date" defaultValue={defaultDueDate} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueTime">Horário</Label>
          <Input id="dueTime" name="dueTime" type="time" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Prioridade</Label>
          <Select value={priority} onValueChange={(v) => v && setPriority(v)}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Baixa</SelectItem>
              <SelectItem value="medium">Média</SelectItem>
              <SelectItem value="high">Alta</SelectItem>
              <SelectItem value="urgent">Urgente</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={status} onValueChange={(v) => v && setStatus(v)}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todo">Pendente</SelectItem>
              <SelectItem value="doing">Em andamento</SelectItem>
              <SelectItem value="done">Concluída</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Categoria</Label>
          <Select value={categoryId} onValueChange={(v) => v && setCategoryId(v)}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Sem categoria" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem categoria</SelectItem>
              {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Projeto</Label>
          <Select value={projectId} onValueChange={(v) => v && setProjectId(v)}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Sem projeto" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem projeto</SelectItem>
              {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Meta</Label>
          <Select value={goalId} onValueChange={(v) => v && setGoalId(v)}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Sem meta" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem meta</SelectItem>
              {goals.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Área da vida</Label>
          <Select value={areaId} onValueChange={(v) => v && setAreaId(v)}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Sem área" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem área</SelectItem>
              {areas.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Recorrência</Label>
          <Select value={recurrence} onValueChange={(v) => v && setRecurrence(v)}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Não se repete</SelectItem>
              <SelectItem value="daily">Diária</SelectItem>
              <SelectItem value="weekly">Semanal</SelectItem>
              <SelectItem value="monthly">Mensal</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reminderAt">Lembrete</Label>
          <Input id="reminderAt" name="reminderAt" type="datetime-local" />
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          <Plus className="size-4" /> {pending ? "Salvando..." : "Adicionar tarefa"}
        </Button>
        {compact ? <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button> : null}
      </div>
    </form>
  );
}
