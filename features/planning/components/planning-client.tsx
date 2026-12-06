"use client";

import { useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarRange, ChevronLeft, ChevronRight, Plus, RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { PERIODS, PERIOD_LABELS } from "../types";
import type {
  AnnualPlanView, GoalOption, HistoryEntry, MonthlyPlanView, PeriodContextData,
  PlanningPeriod, ProjectOption, TaskOption, WeeklyPlanView,
} from "../types";
import type { TaskSummary } from "./indicators";
import { TaskIndicators } from "./indicators";
import { WeeklyEditor } from "./weekly-editor";
import { MonthlyEditor } from "./monthly-editor";
import { AnnualEditor } from "./annual-editor";
import { PeriodContext } from "./period-context";
import { HistoryPanel } from "./history-panel";

export type PlanningClientProps = {
  period: PlanningPeriod;
  /** chave do período (weekStart YYYY-MM-DD | YYYY-MM | YYYY) */
  periodKey: string;
  today: string;
  label: string;
  rangeLabel: string;
  hasPlan: boolean;
  prevKey: string;
  nextKey: string;
  newKey: string;
  summary: TaskSummary;
  weekly: WeeklyPlanView | null;
  monthly: MonthlyPlanView | null;
  annual: AnnualPlanView | null;
  tasks: TaskOption[];
  goals: GoalOption[];
  projects: ProjectOption[];
  context: PeriodContextData;
  history: HistoryEntry[];
  linkedGoalIds: string[];
  linkedProjectIds: string[];
};

function href(period: PlanningPeriod, key?: string): string {
  return key ? `/planning?period=${period}&key=${encodeURIComponent(key)}` : `/planning?period=${period}`;
}

export function PlanningClient(props: PlanningClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  // Atualização automática dos dados reais ao voltar para a janela.
  useEffect(() => {
    function onFocus() { startTransition(() => router.refresh()); }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [router]);

  const { period, periodKey } = props;

  return (
    <div className="space-y-5">
      {/* Cabeçalho compacto */}
      <PageHeader
        title="Planejamento"
        description="Organize sua semana, seu mês e seu ano com foco e revisão."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/50 p-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Seletor segmentado */}
        <div className="inline-flex w-full rounded-lg border border-border/70 bg-background p-1 sm:w-auto" role="tablist" aria-label="Período">
          {PERIODS.map((p) => {
            const active = p === period;
            return (
              <Link
                key={p}
                href={href(p)}
                role="tab"
                aria-selected={active}
                className={`flex-1 rounded-md px-3 py-1.5 text-center text-sm font-medium transition-colors sm:flex-none ${
                  active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {PERIOD_LABELS[p]}
              </Link>
            );
          })}
        </div>

        {/* Navegação de período */}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon-sm" nativeButton={false} render={<Link href={href(period, props.prevKey)} aria-label="Período anterior" />}>
            <ChevronLeft className="size-4" />
          </Button>
          <div className="min-w-0 flex-1 text-center sm:min-w-44">
            <p className="flex items-center justify-center gap-1.5 text-sm font-medium">
              <CalendarRange className="size-3.5 text-muted-foreground" />
              <span className="truncate">{props.label}</span>
              {props.hasPlan ? <Badge variant="secondary" className="h-4 px-1 text-[10px]">salvo</Badge> : <Badge variant="outline" className="h-4 px-1 text-[10px]">novo</Badge>}
            </p>
            <p className="text-xs text-muted-foreground">{props.rangeLabel}</p>
          </div>
          <Button variant="outline" size="icon-sm" nativeButton={false} render={<Link href={href(period, props.nextKey)} aria-label="Próximo período" />}>
            <ChevronRight className="size-4" />
          </Button>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={href(period)} aria-label="Voltar ao período atual" />}>
            <RotateCcw className="size-4" /> Hoje
          </Button>
          <Button size="sm" nativeButton={false} render={<Link href={href(period, props.newKey)} />}>
            <Plus className="size-4" /> Novo
          </Button>
        </div>
      </div>

      {/* Indicadores compactos e secundários */}
      <div className="flex items-center justify-between gap-2">
        <TaskIndicators summary={props.summary} />
        <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex"><Sparkles className="size-3.5" /> {PERIOD_LABELS[period]} · {periodKey}</span>
      </div>

      {/* Editor do período (apenas o selecionado) */}
      {period === "weekly" && props.weekly ? (
        <WeeklyEditor key={`weekly-${periodKey}`} initial={props.weekly} weekStart={periodKey} tasks={props.tasks} goals={props.goals} projects={props.projects} />
      ) : null}
      {period === "monthly" && props.monthly ? (
        <MonthlyEditor key={`monthly-${periodKey}`} initial={props.monthly} month={periodKey} tasks={props.tasks} goals={props.goals} projects={props.projects} />
      ) : null}
      {period === "annual" && props.annual ? (
        <AnnualEditor key={`annual-${periodKey}`} initial={props.annual} year={Number(periodKey)} tasks={props.tasks} goals={props.goals} projects={props.projects} />
      ) : null}

      {/* Contexto real do período (integrações) */}
      <PeriodContext
        context={props.context}
        goals={props.goals}
        projects={props.projects}
        linkedGoalIds={props.linkedGoalIds}
        linkedProjectIds={props.linkedProjectIds}
        showFinance={period !== "weekly"}
      />

      {/* Histórico */}
      <HistoryPanel period={period} entries={props.history} />
    </div>
  );
}
