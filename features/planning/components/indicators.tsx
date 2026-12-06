"use client";

import { CircleAlert, CircleCheck, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";

export type TaskSummary = { total: number; done: number; pending: number; today: number; overdue: number };

/** Indicadores compactos e secundários (dados reais do módulo de tarefas). */
export function TaskIndicators({ summary }: { summary: TaskSummary }) {
  const items = [
    { label: "Pendentes", value: summary.pending, icon: ListChecks, tone: "text-muted-foreground" },
    { label: "Concluídas", value: summary.done, icon: CircleCheck, tone: "text-emerald-600 dark:text-emerald-400" },
    { label: "Atrasadas", value: summary.overdue, icon: CircleAlert, tone: summary.overdue > 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Indicadores de tarefas">
      {items.map((it) => (
        <div key={it.label} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card/50 px-2.5 py-1.5">
          <it.icon className={cn("size-3.5", it.tone)} />
          <span className="text-base font-semibold tabular-nums leading-none">{it.value}</span>
          <span className="text-[11px] text-muted-foreground">{it.label}</span>
        </div>
      ))}
    </div>
  );
}
