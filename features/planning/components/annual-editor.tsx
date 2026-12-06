"use client";

import { useState } from "react";
import { Flag, Rocket, Sparkles, Target } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { saveYearlyPlanAction } from "../actions";
import { serializeMilestoneList, serializeObjectiveList } from "../lists";
import type { AnnualPlanView, GoalOption, MilestoneItem, ObjectiveItem, ProjectOption, TaskOption } from "../types";
import { CollapsibleSection, Field } from "./collapsible-section";
import { MilestoneListEditor } from "./milestone-list-editor";
import { ObjectiveListEditor } from "./objective-list-editor";
import { SaveBar } from "./save-bar";
import { usePlanSave } from "./use-plan-save";
import { useUnsavedWarning } from "./use-unsaved-warning";

const TEXTAREA_CLASS = "min-h-[88px] resize-y text-sm";

type AnnualState = {
  vision: string;
  whatToBuild: string;
  keyResult: string;
  objectives: ObjectiveItem[];
  milestones: MilestoneItem[];
  wins: string;
  difficulties: string;
  lessons: string;
  review: string;
};

export function AnnualEditor({ initial, year, tasks, goals, projects }: { initial: AnnualPlanView; year: number; tasks: TaskOption[]; goals: GoalOption[]; projects: ProjectOption[] }) {
  void tasks; void projects;
  const [s, setS] = useState<AnnualState>({
    vision: initial.vision,
    whatToBuild: initial.whatToBuild,
    keyResult: initial.keyResult,
    objectives: initial.objectives,
    milestones: initial.milestones,
    wins: initial.wins,
    difficulties: initial.difficulties,
    lessons: initial.lessons,
    review: initial.review,
  });
  const [dirty, setDirty] = useState(false);
  const { status, error, savedAt, pending, save } = usePlanSave();
  useUnsavedWarning(dirty);

  function patch(p: Partial<AnnualState>) { setS((cur) => ({ ...cur, ...p })); setDirty(true); }

  function onSave() {
    const fd = new FormData();
    fd.set("year", String(year));
    fd.set("vision", s.vision);
    fd.set("whatToBuild", s.whatToBuild);
    fd.set("keyResult", s.keyResult);
    fd.set("objectives", serializeObjectiveList(s.objectives));
    fd.set("milestones", serializeMilestoneList(s.milestones));
    fd.set("wins", s.wins);
    fd.set("difficulties", s.difficulties);
    fd.set("lessons", s.lessons);
    fd.set("review", s.review);
    save(async () => {
      const r = await saveYearlyPlanAction(fd);
      if (r.ok) setDirty(false);
      return r;
    }, "Planejamento anual salvo.");
  }

  return (
    <div className="space-y-3">
      {/* 1. Visão do ano */}
      <CollapsibleSection title="Visão do ano" description="Direção principal, o que construir e o resultado mais importante" icon={<Rocket className="size-4" />} defaultOpen>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Tema ou direção principal do ano">
            <Textarea className={TEXTAREA_CLASS} value={s.vision} onChange={(e) => patch({ vision: e.target.value })} placeholder="Qual é o tema do ano?" />
          </Field>
          <Field label="O que desejo construir">
            <Textarea className={TEXTAREA_CLASS} value={s.whatToBuild} onChange={(e) => patch({ whatToBuild: e.target.value })} placeholder="O que quero criar ou conquistar?" />
          </Field>
          <Field label="Qual resultado considero mais importante">
            <Textarea className={TEXTAREA_CLASS} value={s.keyResult} onChange={(e) => patch({ keyResult: e.target.value })} placeholder="A única coisa que mais importa…" />
          </Field>
        </div>
      </CollapsibleSection>

      {/* 2. Grandes objetivos */}
      <CollapsibleSection
        title="Grandes objetivos"
        description="Pessoal, profissional, financeiro, acadêmico e outras áreas"
        icon={<Target className="size-4" />}
        defaultOpen
        aside={<span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{s.objectives.filter((o) => o.done).length}/{s.objectives.length}</span>}
      >
        <ObjectiveListEditor items={s.objectives} onChange={(items) => patch({ objectives: items })} goals={goals} />
      </CollapsibleSection>

      {/* 3. Marcos do ano */}
      <CollapsibleSection title="Marcos do ano" description="Conquistas, etapas e datas relevantes" icon={<Flag className="size-4" />}>
        <MilestoneListEditor items={s.milestones} onChange={(items) => patch({ milestones: items })} />
      </CollapsibleSection>

      {/* 4. Revisão anual */}
      <CollapsibleSection title="Revisão anual" description="Conquistas, dificuldades, aprendizados e avaliação geral" icon={<Sparkles className="size-4" />}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Principais conquistas">
            <Textarea className={TEXTAREA_CLASS} value={s.wins} onChange={(e) => patch({ wins: e.target.value })} placeholder="O que foi realizado?" />
          </Field>
          <Field label="Dificuldades">
            <Textarea className={TEXTAREA_CLASS} value={s.difficulties} onChange={(e) => patch({ difficulties: e.target.value })} placeholder="O que pesou no ano?" />
          </Field>
          <Field label="Aprendizados">
            <Textarea className={TEXTAREA_CLASS} value={s.lessons} onChange={(e) => patch({ lessons: e.target.value })} placeholder="O que aprendi?" />
          </Field>
          <Field label="Avaliação geral do ano">
            <Textarea className={TEXTAREA_CLASS} value={s.review} onChange={(e) => patch({ review: e.target.value })} placeholder="Como foi o ano no geral?" />
          </Field>
        </div>
      </CollapsibleSection>

      <SaveBar status={status} error={error} savedAt={savedAt} pending={pending} onSave={onSave} dirty={dirty} />
    </div>
  );
}

