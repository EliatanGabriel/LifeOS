"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setGoalCompletionAction, updateGoalValueAction, updateGoalProgressAction, setGoalProgressCompletionAction } from "../actions";
import { goalTypeOf, type StoredMetricType } from "../progress";

type Props = {
  goalId: string;
  metricType: StoredMetricType;
  status: string;
  currentValue: number;
  targetValue: number;
  startValue: number;
  progressPercent: number;
  unit: string | null;
};

/** Controle de progresso por tipo de meta (mantém a lógica após a criação). */
export function GoalProgressControl(props: Props) {
  const type = goalTypeOf(props.metricType);
  if (type === "completion") return <CompletionControl goalId={props.goalId} status={props.status} />;
  if (type === "numeric") return <NumericControl {...props} />;
  return <ProgressControl {...props} />;
}

function useRun() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<unknown>) =>
    startTransition(async () => { await fn(); router.refresh(); });
  return { pending, run };
}

function CompletionControl({ goalId, status }: { goalId: string; status: string }) {
  const { pending, run } = useRun();
  const done = status === "done";
  return (
    <div className="space-y-3">
      <div className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium ${done ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`}>
        {done ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
        {done ? "Concluída" : "Pendente"}
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); const fd = new FormData(); fd.set("goalId", goalId); fd.set("completed", String(!done)); run(() => setGoalCompletionAction(fd)); }}
      >
        <Button type="submit" variant={done ? "outline" : "default"} disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : done ? <Circle className="size-4" /> : <CheckCircle2 className="size-4" />}
          {done ? "Reabrir" : "Marcar como concluída"}
        </Button>
      </form>
    </div>
  );
}

function NumericControl(props: Props) {
  const { pending, run } = useRun();
  const [value, setValue] = useState(String(props.currentValue));
  const [note, setNote] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(); fd.set("goalId", props.goalId); fd.set("currentValue", value); fd.set("note", note); run(async () => { await updateGoalValueAction(fd); setNote(""); }); }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1"><Label className="text-xs">Valor inicial</Label><Input value={String(props.startValue)} readOnly className="h-9 bg-muted/50" /></div>
        <div className="space-y-1"><Label className="text-xs">Valor desejado</Label><Input value={String(props.targetValue)} readOnly className="h-9 bg-muted/50" /></div>
        <div className="space-y-1"><Label className="text-xs">Valor atual{props.unit ? ` (${props.unit})` : ""}</Label><Input type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} className="h-9" /></div>
      </div>
      <div className="space-y-1"><Label className="text-xs">Nota (opcional)</Label><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="O que avançou?" maxLength={300} className="h-9" /></div>
      <Button type="submit" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : null}Atualizar valor atual</Button>
    </form>
  );
}

function ProgressControl(props: Props) {
  const { pending, run } = useRun();
  const [percent, setPercent] = useState(String(Math.round(props.progressPercent)));
  const [note, setNote] = useState("");
  const num = Math.max(0, Math.min(100, Number(percent) || 0));
  const done = props.status === "done";
  return (
    <div className="space-y-3">
      <form
        className="space-y-3"
        onSubmit={(e) => { e.preventDefault(); const fd = new FormData(); fd.set("goalId", props.goalId); fd.set("progressPercent", String(num)); fd.set("note", note); run(async () => { await updateGoalProgressAction(fd); setNote(""); }); }}
      >
        <div className="space-y-1"><Label className="text-xs">Progresso (%)</Label><Input type="number" min={0} max={100} step={1} value={percent} onChange={(e) => setPercent(e.target.value)} className="h-9" /></div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={done ? 100 : num} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${done ? 100 : num}%` }} /></div>
        <div className="space-y-1"><Label className="text-xs">Nota (opcional)</Label><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="O que avançou?" maxLength={300} className="h-9" /></div>
        <Button type="submit" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : null}Atualizar progresso</Button>
      </form>
      {(num >= 100 || done) ? (
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(); fd.set("goalId", props.goalId); fd.set("completed", String(!done)); run(() => setGoalProgressCompletionAction(fd)); }}>
          <Button type="submit" variant={done ? "outline" : "secondary"} size="sm" disabled={pending}>
            {done ? <Circle className="size-4" /> : <CheckCircle2 className="size-4" />}{done ? "Reabrir" : "Marcar como concluída"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
