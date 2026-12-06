import Link from "next/link";
import { CalendarDays, CheckSquare, Target, Flag, Activity, Timer, Clock } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { getTimeline, type TimelineItem } from "@/features/focus/timeline";
import { formatDateBR } from "@/lib/utils";

const KIND: Record<TimelineItem["kind"], { label: string; icon: React.ReactNode; cls: string }> = {
  evento: { label: "Compromisso", icon: <CalendarDays className="size-4" />, cls: "bg-sky-500/10 text-sky-600" },
  tarefa: { label: "Tarefa", icon: <CheckSquare className="size-4" />, cls: "bg-emerald-500/10 text-emerald-600" },
  meta: { label: "Meta", icon: <Target className="size-4" />, cls: "bg-violet-500/10 text-violet-600" },
  marco: { label: "Marco", icon: <Flag className="size-4" />, cls: "bg-amber-500/10 text-amber-600" },
  atividade: { label: "Atividade", icon: <Activity className="size-4" />, cls: "bg-muted text-muted-foreground" },
  foco: { label: "Foco", icon: <Timer className="size-4" />, cls: "bg-primary/10 text-primary" },
};

export default async function TimelinePage() {
  const items = await getTimeline(undefined, undefined, 200);
  // agrupar por dia
  const groups = new Map<string, TimelineItem[]>();
  for (const it of items) { const k = it.date; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(it); }

  return (
    <div className="space-y-6">
      <PageHeader title="Linha do tempo" description="Visão cronológica unificada: compromissos, tarefas, metas, marcos, eventos e sessões de foco. Dados reais." />
      {items.length === 0 ? <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Sem eventos registrados ainda.</CardContent></Card> : (
        <div className="space-y-6">
          {[...groups.entries()].map(([date, list]) => (
            <div key={date}>
              <p className="sticky top-0 z-10 mb-2 bg-background/90 py-1 text-sm font-semibold backdrop-blur">{formatDateBR(date)}</p>
              <ul className="space-y-2">{list.map((it) => { const k = KIND[it.kind]; return (
                <li key={it.id} className="flex items-start gap-3 rounded-lg border p-3">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${k.cls}`}>{k.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{k.label}</span>{it.time ? <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="size-3" />{it.time}</span> : null}</div>
                    <p className="mt-1 text-sm font-medium">{it.href ? <Link href={it.href} className="hover:underline">{it.title}</Link> : it.title}</p>
                    {it.description ? <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{it.description}</p> : null}
                  </div>
                </li>
              ); })}</ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
