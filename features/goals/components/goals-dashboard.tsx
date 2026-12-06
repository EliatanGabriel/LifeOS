import Link from "next/link";
import { Target, TrendingUp, AlertTriangle, Clock, CircleSlash, CheckCircle2, Layers } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { isGoalOverdue, isGoalDueSoon, isGoalStalled, daysUntilDue, goalPriorityRank } from "../utils";
import type { GoalListItem, GoalStats } from "../queries";

function Stat({ icon, label, value, sub, accent }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string; accent?: string }) {
  return (
    <Card><CardContent className="flex items-center gap-3 p-4">
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${accent ?? "bg-primary/10 text-primary"}`}>{icon}</span>
      <div className="min-w-0"><p className="text-2xl font-semibold leading-none tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p>{sub ? <p className="text-[11px] text-muted-foreground">{sub}</p> : null}</div>
    </CardContent></Card>
  );
}

export function GoalsDashboard({ items, stats }: { items: GoalListItem[]; stats: GoalStats }) {
  const active = items.filter((i) => i.goal.status === "active");

  const prioritarias = [...active]
    .filter((i) => i.goal.priority === "urgent" || i.goal.priority === "high" || i.goal.progressPercent < 100)
    .sort((a, b) => goalPriorityRank(a.goal.priority) - goalPriorityRank(b.goal.priority) || a.goal.progressPercent - b.goal.progressPercent)
    .slice(0, 4);

  const proximasDoPrazo = active
    .filter((i) => isGoalOverdue(i.goal) || isGoalDueSoon(i.goal, 14))
    .sort((a, b) => (daysUntilDue(a.goal) ?? 9999) - (daysUntilDue(b.goal) ?? 9999))
    .slice(0, 4);

  const semProgresso = active.filter((i) => isGoalStalled(i.goal, i.lastUpdateAt)).slice(0, 4);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<Target className="size-4" />} label="Metas ativas" value={stats.active} sub={`${stats.total} no total`} />
        <Stat icon={<TrendingUp className="size-4" />} label="Evolução geral" value={`${stats.avgProgress}%`} sub="média das ativas" accent="bg-emerald-500/10 text-emerald-600" />
        <Stat icon={<CheckCircle2 className="size-4" />} label="Concluídas" value={stats.done} sub={`${stats.paused} pausada(s)`} accent="bg-emerald-500/10 text-emerald-600" />
        <Stat icon={<AlertTriangle className="size-4" />} label="Atrasadas" value={stats.overdue} sub={`${stats.dueSoon} próximas (14d)`} accent="bg-rose-500/10 text-rose-600" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Bucket icon={<Layers className="size-4" />} title="Metas prioritárias" items={prioritarias} empty="Nenhuma meta prioritária." render={(i) => `${i.goal.progressPercent}%`} />
        <Bucket icon={<Clock className="size-4" />} title="Próximas do prazo" items={proximasDoPrazo} empty="Nenhuma meta próxima do prazo." render={(i) => { const d = daysUntilDue(i.goal); return isGoalOverdue(i.goal) ? `${Math.abs(d ?? 0)}d atrasada` : `${d ?? 0}d restante(s)`; }} />
        <Bucket icon={<CircleSlash className="size-4" />} title="Sem progresso recente" items={semProgresso} empty="Tudo em movimento." render={() => "sem update"} />
      </div>
    </div>
  );
}

function Bucket({ icon, title, items, empty, render }: { icon: React.ReactNode; title: string; items: GoalListItem[]; empty: string; render: (i: GoalListItem) => string }) {
  return (
    <Card><CardContent className="p-4">
      <p className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold">{icon}{title}</p>
      {items.length === 0 ? <p className="text-xs text-muted-foreground">{empty}</p> : (
        <ul className="space-y-1.5">{items.map((i) => (
          <li key={i.goal.id}><Link href={`/goals/${i.goal.id}`} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40"><span className="min-w-0 truncate">{i.goal.title}</span><span className="shrink-0 text-xs text-muted-foreground tabular-nums">{render(i)}</span></Link></li>
        ))}</ul>
      )}
    </CardContent></Card>
  );
}
