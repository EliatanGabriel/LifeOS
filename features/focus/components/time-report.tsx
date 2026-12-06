"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Clock, FolderKanban, Tag, CheckSquare, Repeat, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatDuration } from "../format";
import type { TimeReport, TimeEntry } from "../queries";

const TOOLTIP = { borderRadius: 8, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 } as const;

export function TimeReportView({ report, entries }: { report: TimeReport; entries: TimeEntry[] }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Mini icon={<Clock className="size-4" />} label="Tempo total" value={formatDuration(report.totalSec)} />
        <Mini icon={<Clock className="size-4" />} label="Sessões" value={report.sessions} />
        <Mini icon={<CheckSquare className="size-4" />} label="Tarefas concluídas" value={report.tasksCompleted} sub={`${report.completionRate}%`} />
        <Mini icon={<Repeat className="size-4" />} label="Consistência hábitos" value={`${report.habitConsistency}%`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><FolderKanban className="size-4" />Tempo por projeto</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">{report.byProject.length === 0 ? <p className="text-sm text-muted-foreground">Sem tempo registrado.</p> : report.byProject.map((p) => <Row key={p.name} name={p.name} value={formatDuration(p.sec)} pct={p.pct} />)}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Tag className="size-4" />Tempo por categoria</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">{report.byCategory.length === 0 ? <p className="text-sm text-muted-foreground">Sem tempo registrado.</p> : report.byCategory.map((c) => <Row key={c.name} name={c.name} value={formatDuration(c.sec)} pct={c.pct} color={c.color} />)}</CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><CheckSquare className="size-4" />Tempo por atividade</CardTitle><CardDescription>Total por tarefa / sessão.</CardDescription></CardHeader>
          <CardContent className="space-y-1.5">{report.byTask.length === 0 ? <p className="text-sm text-muted-foreground">Sem registros.</p> : report.byTask.slice(0, 10).map((t) => <div key={t.id ?? t.name} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm"><span className="min-w-0 truncate">{t.name}</span><span className="shrink-0 tabular-nums text-muted-foreground">{formatDuration(t.sec)} · {t.sessions}x</span></div>)}</CardContent>
        </Card>
      </div>

      {report.daily.some((d) => d.sec > 0) ? (
        <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><TrendingUp className="size-4" />Evolução da produtividade</CardTitle><CardDescription>Tempo por dia.</CardDescription></CardHeader><CardContent className="h-52"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.daily.map((d) => ({ day: d.date.slice(8, 10) + "/" + d.date.slice(5, 7), min: Math.round(d.sec / 60) }))} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" /><XAxis dataKey="day" fontSize={10} tickLine={false} axisLine={false} /><YAxis fontSize={10} width={32} tickLine={false} axisLine={false} /><Tooltip contentStyle={TOOLTIP} /><Bar dataKey="min" name="min" fill="#0ea5e9" radius={[4, 4, 0, 0]} maxBarSize={20} /></BarChart></ResponsiveContainer></CardContent></Card>
      ) : null}

      {/* histórico */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Clock className="size-4" />Histórico de registros</CardTitle></CardHeader>
        <CardContent className="max-h-72 space-y-1.5 overflow-auto">{entries.length === 0 ? <p className="text-sm text-muted-foreground">Sem registros ainda. Use o Modo Foco.</p> : entries.map((e) => <div key={e.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm"><span className="min-w-0 truncate">{e.title}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{e.date.slice(5)} · {formatDuration(e.durationSec)}</span></div>)}</CardContent>
      </Card>
    </div>
  );
}

function Mini({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string }) { return <Card><CardContent className="p-4"><div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div><p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>{sub ? <p className="text-[11px] text-muted-foreground">{sub}</p> : null}</CardContent></Card>; }
function Row({ name, value, pct, color }: { name: string; value: string; pct: number; color?: string }) { return <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm"><span className="inline-flex min-w-0 items-center gap-2">{color ? <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} /> : null}<span className="truncate">{name}</span></span><span className="shrink-0 tabular-nums text-muted-foreground">{value} · {pct}%</span></div>; }
