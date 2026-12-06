"use client";

import { useState } from "react";
import { ListChecks, Sparkles, Target, Trophy } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { saveMonthlyPlanAction } from "../actions";
import { serializePriorityList } from "../lists";
import type { GoalOption, MonthlyPlanView, PriorityItem, ProjectOption, TaskOption } from "../types";
import { CollapsibleSection, Field } from "./collapsible-section";
import { MultiSelect } from "./multi-select";
import { PriorityListEditor } from "./priority-list-editor";
import { SaveBar } from "./save-bar";
import { usePlanSave } from "./use-plan-save";
import { useUnsavedWarning } from "./use-unsaved-warning";

const TEXTAREA_CLASS = "min-h-[88px] resize-y text-sm";

type MonthlyState = {
  objectives: string;
  goalIds: string[];
  priorities: PriorityItem[];
  wins: string;
  review: string;
  whatWorked: string;
  whatToImprove: string;
};

export function MonthlyEditor({ initial, month, tasks, goals, projects }: { initial: MonthlyPlanView; month: string; tasks: TaskOption[]; goals: GoalOption[]; projects: ProjectOption[] }) {
  const [s, setS] = useState<MonthlyState>({
    objectives: initial.objectives,
    goalIds: initial.goalIds,
    priorities: initial.priorities,
    wins: initial.wins,
    review: initial.review,
    whatWorked: initial.whatWorked,
    whatToImprove: initial.whatToImprove,
  });
  const [dirty, setDirty] = useState(false);
  const { status, error, savedAt, pending, save } = usePlanSave();
  useUnsavedWarning(dirty);

  function patch(p: Partial<MonthlyState>) { setS((cur) => ({ ...cur, ...p })); setDirty(true); }

  function onSave() {
    const fd = new FormData();
    fd.set("month", month);
    fd.set("objectives", s.objectives);
    fd.set("goalIds", JSON.stringify(s.goalIds));
    fd.set("priorities", serializePriorityList(s.priorities));
    fd.set("wins", s.wins);
    fd.set("review", s.review);
    fd.set("whatWorked", s.whatWorked);
    fd.set("whatToImprove", s.whatToImprove);
    save(async () => {
      const r = await saveMonthlyPlanAction(fd);
      if (r.ok) setDirty(false);
      return r;
    }, "Planejamento mensal salvo.");
  }

  return (
    <div className="space-y-3">
      {/* 1. Objetivos do mês */}
      <CollapsibleSection title="Objetivos do mês" description="O que desejo alcançar durante o mês" icon={<Target className="size-4" />} defaultOpen>
        <Field label="Objetivos">
          <Textarea className={TEXTAREA_CLASS} value={s.objectives} onChange={(e) => patch({ objectives: e.target.value })} placeholder="O que quero conquistar neste mês?" />
        </Field>
        <MultiSelect label="Vincular metas" options={goals.filter((g) => g.status === "active").map((g) => ({ id: g.id, label: g.title, meta: `${g.progressPercent}%` }))} selected={s.goalIds} onChange={(ids) => patch({ goalIds: ids })} emptyHint="Nenhuma meta cadastrada." />
        {s.goalIds.length > 0 ? (
          <div className="space-y-1.5">
            {s.goalIds.map((id) => {
              const g = goals.find((x) => x.id === id);
              if (!g) return null;
              return (
                <div key={id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-muted-foreground"><span className="truncate">{g.title}</span><span>{g.progressPercent}%</span></div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, g.progressPercent))}%` }} /></div>
                </div>
              );
            })}
          </div>
        ) : null}
      </CollapsibleSection>

      {/* 2. Prioridades */}
      <CollapsibleSection
        title="Prioridades"
        description="Atividades mais importantes do mês"
        icon={<ListChecks className="size-4" />}
        defaultOpen
        aside={<span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{s.priorities.filter((p) => p.done).length}/{s.priorities.length}</span>}
      >
        <PriorityListEditor items={s.priorities} onChange={(items) => patch({ priorities: items })} tasks={tasks} goals={goals} projects={projects} />
      </CollapsibleSection>

      {/* 3. Resultados e conquistas */}
      <CollapsibleSection title="Resultados e conquistas" description="O que consegui realizar" icon={<Trophy className="size-4" />}>
        <Field label="Resultados e conquistas">
          <Textarea className="min-h-[120px] resize-y text-sm" value={s.wins} onChange={(e) => patch({ wins: e.target.value })} placeholder="O que foi realizado neste mês?" />
        </Field>
      </CollapsibleSection>

      {/* 4. Avaliação mensal */}
      <CollapsibleSection title="Avaliação mensal" description="Desempenho, o que funcionou e o que melhorar" icon={<Sparkles className="size-4" />}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Como foi meu desempenho?">
            <Textarea className={TEXTAREA_CLASS} value={s.review} onChange={(e) => patch({ review: e.target.value })} placeholder="Avaliação geral…" />
          </Field>
          <Field label="O que funcionou?">
            <Textarea className={TEXTAREA_CLASS} value={s.whatWorked} onChange={(e) => patch({ whatWorked: e.target.value })} placeholder="O que deu certo…" />
          </Field>
          <Field label="O que precisa melhorar?">
            <Textarea className={TEXTAREA_CLASS} value={s.whatToImprove} onChange={(e) => patch({ whatToImprove: e.target.value })} placeholder="O que ajustar…" />
          </Field>
        </div>
      </CollapsibleSection>

      <SaveBar status={status} error={error} savedAt={savedAt} pending={pending} onSave={onSave} dirty={dirty} />
    </div>
  );
}
