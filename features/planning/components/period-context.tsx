"use client";

import Link from "next/link";
import { CalendarDays, Flag, Flame, ListChecks, PiggyBank, Target, FolderKanban } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CollapsibleSection } from "./collapsible-section";
import { formatCurrencyBRL, formatDateBR } from "@/lib/utils";
import type { GoalOption, PeriodContextData, ProjectOption } from "../types";

/**
 * Contexto real do período, sem duplicar dados dos outros módulos:
 * Calendário, Tarefas, Metas, Projetos, Hábitos e Finanças (somente leitura + links).
 */
export function PeriodContext({ context, goals, projects, linkedGoalIds, linkedProjectIds, showFinance }: { context: PeriodContextData; goals: GoalOption[]; projects: ProjectOption[]; linkedGoalIds: string[]; linkedProjectIds: string[]; showFinance: boolean }) {
  const linkedGoals = linkedGoalIds.map((id) => goals.find((g) => g.id === id)).filter((g): g is GoalOption => Boolean(g));
  const linkedProjects = linkedProjectIds.map((id) => projects.find((p) => p.id === id)).filter((p): p is ProjectOption => Boolean(p));

  return (
    <CollapsibleSection
      title="Contexto do período"
      description="Dados reais dos outros módulos (somente leitura)"
      icon={<CalendarDays className="size-4" />}
      aside={<Badge variant="outline" className="text-[10px]">{context.events.length + context.tasksInPeriod.length}</Badge>}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {/* Compromissos */}
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarDays className="size-3.5" /> Compromissos no período</p>
          {context.events.length === 0 && context.tasksInPeriod.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nada agendado no período.</p>
          ) : (
            <ul className="max-h-44 space-y-1.5 overflow-auto">
              {context.events.map((e) => (
                <li key={`ev-${e.id}`} className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm">
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDateBR(e.date)}{e.startTime ? ` ${e.startTime}` : ""}</span>
                  <span className="min-w-0 flex-1 truncate">{e.title}</span>
                  <Link href="/calendar" className="shrink-0 text-xs text-muted-foreground hover:text-foreground">calendário</Link>
                </li>
              ))}
              {context.tasksInPeriod.filter((t) => t.status !== "done").map((t) => (
                <li key={`tk-${t.id}`} className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm">
                  <ListChecks className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  {t.dueDate ? <span className="shrink-0 text-xs text-muted-foreground">{formatDateBR(t.dueDate)}</span> : null}
                  <Link href="/tasks" className="shrink-0 text-xs text-muted-foreground hover:text-foreground">tarefa</Link>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            {context.tasksPending} pendente(s) · {context.tasksDone} concluída(s){context.tasksOverdue ? ` · ${context.tasksOverdue} atrasada(s)` : ""} no período
          </p>
        </div>

        {/* Metas + Projetos vinculados */}
        <div className="space-y-3">
          {linkedGoals.length > 0 ? (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Target className="size-3.5" /> Metas vinculadas</p>
              {linkedGoals.map((g) => (
                <Link key={g.id} href="/goals" className="block space-y-1 rounded-lg bg-muted/50 px-2.5 py-1.5 hover:bg-muted">
                  <div className="flex items-center justify-between gap-2 text-sm"><span className="min-w-0 truncate">{g.title}</span><span className="shrink-0 text-xs text-muted-foreground">{g.progressPercent}%</span></div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted-foreground/15"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, g.progressPercent))}%` }} /></div>
                </Link>
              ))}
            </div>
          ) : null}
          {linkedProjects.length > 0 ? (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><FolderKanban className="size-3.5" /> Projetos vinculados</p>
              {linkedProjects.map((p) => (
                <Link key={p.id} href="/projects" className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm hover:bg-muted">
                  <span className="min-w-0 truncate">{p.name}</span>
                  <Badge variant="outline" className="h-4 px-1 text-[10px]">{p.status}</Badge>
                </Link>
              ))}
            </div>
          ) : null}
          {linkedGoals.length === 0 && linkedProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">Vincule metas ou projetos no editor para acompanhar progresso real aqui.</p>
          ) : null}
        </div>

        {/* Hábitos */}
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Flame className="size-3.5" /> Hábitos</p>
          <p className="text-sm"><span className="font-medium">{context.habitsActive}</span> ativo(s) · <span className="font-medium">{context.habitLogsDone}</span> registro(s) concluído(s) no período</p>
          <Link href="/habits" className="text-xs text-muted-foreground hover:text-foreground">ir para hábitos →</Link>
        </div>

        {/* Finanças */}
        {showFinance && context.finance ? (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><PiggyBank className="size-3.5" /> Finanças no período</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span className="text-emerald-600 dark:text-emerald-400">+{formatCurrencyBRL(context.finance.incomeCents)}</span>
              <span className="text-rose-600 dark:text-rose-400">-{formatCurrencyBRL(context.finance.expenseCents)}</span>
              <span className={context.finance.resultCents >= 0 ? "text-foreground" : "text-rose-600 dark:text-rose-400"}>{formatCurrencyBRL(context.finance.resultCents)}</span>
            </div>
            <Link href="/finance" className="text-xs text-muted-foreground hover:text-foreground">ir para finanças →</Link>
          </div>
        ) : null}

        {/* Atalho metas */}
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Flag className="size-3.5" /> Atalhos</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link href="/tasks" className="rounded-md border border-border px-2 py-1 hover:bg-muted">Tarefas</Link>
            <Link href="/goals" className="rounded-md border border-border px-2 py-1 hover:bg-muted">Metas</Link>
            <Link href="/projects" className="rounded-md border border-border px-2 py-1 hover:bg-muted">Projetos</Link>
            <Link href="/calendar" className="rounded-md border border-border px-2 py-1 hover:bg-muted">Calendário</Link>
            <Link href="/habits" className="rounded-md border border-border px-2 py-1 hover:bg-muted">Hábitos</Link>
            <Link href="/finance" className="rounded-md border border-border px-2 py-1 hover:bg-muted">Finanças</Link>
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );
}

