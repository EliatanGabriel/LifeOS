"use client";

import { useState } from "react";
import { CalendarCheck, ListChecks, Sparkles, Target } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { saveWeeklyPlanAction } from "../actions";
import { serializePriorityList } from "../lists";
import type { GoalOption, PriorityItem, ProjectOption, TaskOption, WeeklyPlanView } from "../types";
import { CollapsibleSection, Field } from "./collapsible-section";
import { MultiSelect } from "./multi-select";
import { PriorityListEditor } from "./priority-list-editor";
import { SaveBar } from "./save-bar";
import { usePlanSave } from "./use-plan-save";
import { useUnsavedWarning } from "./use-unsaved-warning";

const TEXTAREA_CLASS = "min-h-[88px] resize-y text-sm";

type WeeklyState = {
  mainObjective: string;
  desiredResult: string;
  goalsText: string;
  goalIds: string[];
  projectIds: string[];
  priorities: PriorityItem[];
  wins: string;
  pending: string;
  lessons: string;
  reviewReflection: string;
  nextWeekContinue: string;
  nextWeekReorganize: string;
  nextWeekPriorities: string;
};

export function WeeklyEditor({ initial, weekStart, tasks, goals, projects }: { initial: WeeklyPlanView; weekStart: string; tasks: TaskOption[]; goals: GoalOption[]; projects: ProjectOption[] }) {
  const [s, setS] = useState<WeeklyState>({
    mainObjective: initial.mainObjective,
    desiredResult: initial.desiredResult,
    goalsText: initial.goalsText,
    goalIds: initial.goalIds,
    projectIds: initial.projectIds,
    priorities: initial.priorities,
    wins: initial.wins,
    pending: initial.pending,
    lessons: initial.lessons,
    reviewReflection: initial.reviewReflection,
    nextWeekContinue: initial.nextWeekContinue,
    nextWeekReorganize: initial.nextWeekReorganize,
    nextWeekPriorities: initial.nextWeekPriorities,
  });
  const [dirty, setDirty] = useState(false);
  const { status, error, savedAt, pending, save } = usePlanSave();
  useUnsavedWarning(dirty);

  function patch(p: Partial<WeeklyState>) { setS((cur) => ({ ...cur, ...p })); setDirty(true); }

  function onSave() {
    const fd = new FormData();
    fd.set("weekStart", weekStart);
    fd.set("mainObjective", s.mainObjective);
    fd.set("desiredResult", s.desiredResult);
    fd.set("goalsText", s.goalsText);
    fd.set("goalIds", JSON.stringify(s.goalIds));
    fd.set("projectIds", JSON.stringify(s.projectIds));
    fd.set("priorities", serializePriorityList(s.priorities));
    fd.set("wins", s.wins);
    fd.set("pending", s.pending);
    fd.set("lessons", s.lessons);
    fd.set("reviewReflection", s.reviewReflection);
    fd.set("nextWeekContinue", s.nextWeekContinue);
    fd.set("nextWeekReorganize", s.nextWeekReorganize);
    fd.set("nextWeekPriorities", s.nextWeekPriorities);
    save(async () => {
      const r = await saveWeeklyPlanAction(fd);
      if (r.ok) setDirty(false);
      return r;
    }, "Planejamento semanal salvo.");
  }

  return (
    <div className="space-y-3">
      {/* 1. Foco da semana */}
      <CollapsibleSection title="Foco da semana" description="Objetivo principal, resultado desejado e prioridades" icon={<Target className="size-4" />} defaultOpen>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Principal objetivo da semana">
            <Textarea className={TEXTAREA_CLASS} value={s.mainObjective} onChange={(e) => patch({ mainObjective: e.target.value })} placeholder="O que mais importa conquistar nesta semana?" />
          </Field>
          <Field label="Resultado que desejo alcançar">
            <Textarea className={TEXTAREA_CLASS} value={s.desiredResult} onChange={(e) => patch({ desiredResult: e.target.value })} placeholder="Como sei que a semana foi bem-sucedida?" />
          </Field>
        </div>
        <Field label="Metas ou projetos prioritários" hint="Texto livre; vincule metas e projetos reais abaixo.">
          <Textarea className={TEXTAREA_CLASS} value={s.goalsText} onChange={(e) => patch({ goalsText: e.target.value })} placeholder="Metas ou projetos em foco…" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <MultiSelect label="Vincular metas" options={goals.filter((g) => g.status === "active").map((g) => ({ id: g.id, label: g.title, meta: `${g.progressPercent}%` }))} selected={s.goalIds} onChange={(ids) => patch({ goalIds: ids })} emptyHint="Nenhuma meta cadastrada." />
          <MultiSelect label="Vincular projetos" options={projects.filter((p) => p.status === "active").map((p) => ({ id: p.id, label: p.name }))} selected={s.projectIds} onChange={(ids) => patch({ projectIds: ids })} emptyHint="Nenhum projeto cadastrado." />
        </div>
      </CollapsibleSection>

      {/* 2. Prioridades */}
      <CollapsibleSection
        title="Prioridades"
        description="Lista da semana, reordenável, com integração a tarefas"
        icon={<ListChecks className="size-4" />}
        defaultOpen
        aside={<span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{s.priorities.filter((p) => p.done).length}/{s.priorities.length}</span>}
      >
        <PriorityListEditor items={s.priorities} onChange={(items) => patch({ priorities: items })} tasks={tasks} goals={goals} projects={projects} />
      </CollapsibleSection>

      {/* 3. Revisão da semana */}
      <CollapsibleSection title="Revisão da semana" description="Conquistas, pendências, aprendizados e reflexão" icon={<Sparkles className="size-4" />}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Principais conquistas">
            <Textarea className={TEXTAREA_CLASS} value={s.wins} onChange={(e) => patch({ wins: e.target.value })} placeholder="O que deu certo?" />
          </Field>
          <Field label="Pendências e dificuldades">
            <Textarea className={TEXTAREA_CLASS} value={s.pending} onChange={(e) => patch({ pending: e.target.value })} placeholder="O que ficou para trás ou travou?" />
          </Field>
          <Field label="Aprendizados">
            <Textarea className={TEXTAREA_CLASS} value={s.lessons} onChange={(e) => patch({ lessons: e.target.value })} placeholder="O que aprendi?" />
          </Field>
          <Field label="Reflexão sobre a semana">
            <Textarea className={TEXTAREA_CLASS} value={s.reviewReflection} onChange={(e) => patch({ reviewReflection: e.target.value })} placeholder="Como foi no geral?" />
          </Field>
        </div>
      </CollapsibleSection>

      {/* 4. Próxima semana */}
      <CollapsibleSection title="Próxima semana" description="Continuar, reorganizar e preparar" icon={<CalendarCheck className="size-4" />}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Pontos que precisam continuar">
            <Textarea className={TEXTAREA_CLASS} value={s.nextWeekContinue} onChange={(e) => patch({ nextWeekContinue: e.target.value })} placeholder="Carry-over…" />
          </Field>
          <Field label="Atividades que precisam ser reorganizadas">
            <Textarea className={TEXTAREA_CLASS} value={s.nextWeekReorganize} onChange={(e) => patch({ nextWeekReorganize: e.target.value })} placeholder="O que replanejar?" />
          </Field>
          <Field label="Preparação das próximas prioridades">
            <Textarea className={TEXTAREA_CLASS} value={s.nextWeekPriorities} onChange={(e) => patch({ nextWeekPriorities: e.target.value })} placeholder="Prioridades da próxima semana…" />
          </Field>
        </div>
      </CollapsibleSection>

      <SaveBar status={status} error={error} savedAt={savedAt} pending={pending} onSave={onSave} dirty={dirty} />
    </div>
  );
}

