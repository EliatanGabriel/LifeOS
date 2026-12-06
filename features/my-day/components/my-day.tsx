"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays, Check, CheckSquare, Clock, ListChecks, Loader2, Plus, Repeat, Target, ChevronLeft, ChevronRight, AlertTriangle, Sun,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toggleTaskStatusAction, createTaskAction } from "@/features/tasks/actions";
import { logHabitAction } from "@/features/habits/actions";
import { formatDateBR } from "@/lib/utils";
import type { MyDay, MyDayTask, MyDayEvent } from "../queries";

const PRIORITY: Record<string, { label: string; cls: string; rank: number }> = {
  urgent: { label: "Urgente", cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400", rank: 0 },
  high: { label: "Alta", cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400", rank: 1 },
  medium: { label: "Média", cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400", rank: 2 },
  low: { label: "Baixa", cls: "bg-muted text-muted-foreground", rank: 3 },
};

function pct(n: number) { return Math.max(0, Math.min(100, n)); }

function ProgressBar({ value, tone = "bg-primary" }: { value: number; tone?: string }) {
  return <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct(value)} aria-valuemin={0} aria-valuemax={100}>
    <div className={`h-full rounded-full transition-all ${tone}`} style={{ width: `${pct(value)}%` }} />
  </div>;
}

function SectionHeader({ icon, title, sub, href, action }: { icon: React.ReactNode; title: string; sub?: string; href?: string; action?: React.ReactNode }) {
  return (
    <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
        <div className="min-w-0"><CardTitle className="text-base">{title}</CardTitle>{sub ? <CardDescription className="mt-0.5">{sub}</CardDescription> : null}</div>
      </div>
      {action ?? (href ? <Link href={href} className="shrink-0 text-xs text-muted-foreground hover:text-foreground">Ver tudo</Link> : null)}
    </CardHeader>
  );
}

function TaskRow({ task, onToggle, pending }: { task: MyDayTask; onToggle: (id: string) => void; pending: boolean }) {
  const pr = PRIORITY[task.priority] ?? PRIORITY.medium;
  const done = task.status === "done";
  return (
    <li className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${done ? "bg-muted/30" : "hover:bg-muted/40"}`}>
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        disabled={pending}
        aria-label={done ? `Reabrir tarefa: ${task.title}` : `Concluir tarefa: ${task.title}`}
        aria-pressed={done}
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors ${done ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary"}`}
      >
        {done ? <Check className="size-3.5" /> : null}
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/tasks/${task.id}`} className={`font-medium ${done ? "text-muted-foreground line-through" : ""}`}>{task.title}</Link>
          <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${pr.cls}`}>{pr.label}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
          {task.dueTime ? <span className="inline-flex items-center gap-1"><Clock className="size-3" />{task.dueTime}</span> : null}
          {task.dueDate ? <span>{formatDateBR(task.dueDate)}</span> : null}
        </div>
      </div>
    </li>
  );
}

function EventRow({ e }: { e: MyDayEvent }) {
  return (
    <li className="flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm hover:bg-muted/40">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><CalendarDays className="size-3.5" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{e.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Clock className="size-3" />{e.startTime ?? "—"}{e.endTime ? ` – ${e.endTime}` : ""}</span>
          {e.categoryName ? <span className="inline-flex items-center gap-1">{e.categoryColor ? <span className="size-2 rounded-full" style={{ backgroundColor: e.categoryColor }} /> : null}{e.categoryName}</span> : null}
        </div>
      </div>
      <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Compromisso</span>
    </li>
  );
}

export function MyDayView({ day, date, prevDate, nextDate, today }: { day: MyDay; date: string; prevDate: string; nextDate: string; today: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [title, setTitle] = React.useState("");
  const [priority, setPriority] = React.useState<string>("medium");
  const [captureDate, setCaptureDate] = React.useState(date);

  function toggleTask(id: string) { startTransition(async () => { await toggleTaskStatusAction(id); router.refresh(); }); }
  function toggleHabit(id: string) {
    startTransition(async () => { const fd = new FormData(); fd.set("habitId", id); fd.set("date", date); await logHabitAction(fd); router.refresh(); });
  }
  async function quickAdd(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim(); if (!t) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("title", t); fd.set("priority", priority); fd.set("dueDate", captureDate); fd.set("status", "todo");
      const res = await createTaskAction(fd);
      if (res.ok) { setTitle(""); router.refresh(); }
    });
  }

  const { scheduled, overdue, events, habits, progress } = day;
  const activeTasks = scheduled.filter((t) => t.status !== "done");
  const doneTasks = scheduled.filter((t) => t.status === "done");

  return (
    <div className="space-y-5">
      {/* navegação de datas */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Link href={`/my-day?date=${prevDate}`} aria-label="Dia anterior" className="flex size-9 items-center justify-center rounded-lg border hover:bg-muted"><ChevronLeft className="size-4" /></Link>
          <div className="min-w-0 px-1">
            <p className="text-sm font-semibold capitalize">{formatLongDate(date)}</p>
            <p className="text-xs text-muted-foreground">{date}</p>
          </div>
          <Link href={`/my-day?date=${nextDate}`} aria-label="Próximo dia" className="flex size-9 items-center justify-center rounded-lg border hover:bg-muted"><ChevronRight className="size-4" /></Link>
        </div>
        <div className="flex items-center gap-2">
          {date !== today ? <Link href={`/my-day?date=${today}`} className="rounded-lg border px-3 py-2 text-xs hover:bg-muted">Hoje</Link> : null}
          <Link href="/calendar" className="rounded-lg border px-3 py-2 text-xs hover:bg-muted">Calendário</Link>
        </div>
      </div>

      {/* progresso */}
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sun className="size-5" /></span>
              <div>
                <p className="text-sm font-semibold">Conclusão do dia</p>
                <p className="text-xs text-muted-foreground">{progress.tasksDone} de {progress.tasksTotal} tarefa(s) · {progress.tasksRemaining} restante(s)</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="text-3xl font-semibold tabular-nums">{progress.progressPct}%</span>
            </div>
          </div>
          <div className="mt-4"><ProgressBar value={progress.progressPct} tone={progress.progressPct === 100 ? "bg-emerald-500" : "bg-primary"} /></div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-lg bg-muted/40 px-3 py-2"><p className="text-muted-foreground">Tarefas concluídas</p><p className="mt-0.5 font-semibold tabular-nums">{progress.tasksDone}</p></div>
            <div className="rounded-lg bg-muted/40 px-3 py-2"><p className="text-muted-foreground">Restantes</p><p className="mt-0.5 font-semibold tabular-nums">{progress.tasksRemaining}</p></div>
            <div className="rounded-lg bg-muted/40 px-3 py-2"><p className="text-muted-foreground">Hábitos</p><p className="mt-0.5 font-semibold tabular-nums">{progress.habitsDone}/{progress.habitsTotal} · {progress.habitsPct}%</p></div>
          </div>
        </CardContent>
      </Card>

      {/* captura rápida */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={quickAdd} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border px-3 py-2">
              <Plus className="size-4 shrink-0 text-muted-foreground" />
              <input
                value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="Adicionar tarefa rápida..." aria-label="Título da tarefa"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            <div className="flex items-center gap-2">
              <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Prioridade" className="rounded-lg border bg-background px-2 py-2 text-sm">
                <option value="urgent">Urgente</option>
                <option value="high">Alta</option>
                <option value="medium">Média</option>
                <option value="low">Baixa</option>
              </select>
              <input type="date" value={captureDate} onChange={(e) => setCaptureDate(e.target.value)} aria-label="Data" className="rounded-lg border bg-background px-2 py-2 text-sm" />
              <Button type="submit" size="sm" disabled={pending || !title.trim()}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Adicionar</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* tarefas */}
        <Card className="lg:col-span-2">
          <SectionHeader icon={<CheckSquare className="size-4" />} title="Tarefas do dia" sub={`${activeTasks.length} pendente(s) · ${doneTasks.length} concluída(s)`} href="/tasks" />
          <CardContent className="space-y-4">
            {scheduled.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center"><p className="text-sm font-medium">Nenhuma tarefa programada</p><p className="mt-1 text-xs text-muted-foreground">Adicione uma tarefa rápida acima ou planeje no Calendário.</p></div>
            ) : (
              <ul className="space-y-2">
                {activeTasks.map((t) => <TaskRow key={t.id} task={t} onToggle={toggleTask} pending={pending} />)}
                {doneTasks.map((t) => <TaskRow key={t.id} task={t} onToggle={toggleTask} pending={pending} />)}
              </ul>
            )}

            {/* atrasadas */}
            {overdue.length > 0 ? (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400"><AlertTriangle className="size-3.5" />Tarefas atrasadas ({overdue.length})</p>
                <ul className="space-y-2">{overdue.map((t) => <TaskRow key={t.id} task={t} onToggle={toggleTask} pending={pending} />)}</ul>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* agenda + hábitos */}
        <div className="space-y-4">
          <Card>
            <SectionHeader icon={<CalendarDays className="size-4" />} title="Agenda" sub="Compromissos do dia" href="/calendar" />
            <CardContent>
              {events.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum compromisso.</p> : <ul className="space-y-2">{events.map((e) => <EventRow key={e.id} e={e} />)}</ul>}
            </CardContent>
          </Card>

          <Card>
            <SectionHeader icon={<Repeat className="size-4" />} title="Hábitos" sub={`${progress.habitsDone}/${progress.habitsTotal} feitos`} href="/habits" />
            <CardContent className="space-y-2">
              {habits.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum hábito para hoje.</p> : habits.map((h) => (
                <button key={h.id} type="button" onClick={() => toggleHabit(h.id)} disabled={pending}
                  aria-pressed={h.done}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted/40 ${h.done ? "bg-muted/30" : ""}`}>
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <span className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${h.done ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>{h.done ? <Check className="size-3.5" /> : null}</span>
                    <span className="truncate">{h.name}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{h.done ? "Feito" : h.timeOfDay ?? "Pendente"}</span>
                </button>
              ))}
              {habits.length > 0 ? <div className="pt-1"><ProgressBar value={progress.habitsPct} tone="bg-emerald-500" /></div> : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* resumo inferior */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 p-4"><span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600"><ListChecks className="size-4" /></span><div><p className="text-2xl font-semibold tabular-nums">{progress.tasksDone}</p><p className="text-xs text-muted-foreground">Concluídas</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><span className="flex size-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600"><Clock className="size-4" /></span><div><p className="text-2xl font-semibold tabular-nums">{progress.tasksRemaining}</p><p className="text-xs text-muted-foreground">Restantes</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><span className="flex size-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600"><Target className="size-4" /></span><div><p className="text-2xl font-semibold tabular-nums">{progress.progressPct}%</p><p className="text-xs text-muted-foreground">Execução</p></div></CardContent></Card>
      </div>
    </div>
  );
}

function formatLongDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(date + "T00:00:00"));
}
