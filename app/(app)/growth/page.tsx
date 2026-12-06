import { resolvePeriod } from "@/features/reports/period";
import { getPersonalStats, getProductivityStats, getFinanceStats, getAreaProgress, getComparison } from "@/features/reports/queries";
import { getTimeReports } from "@/features/focus/queries";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrencyBRL } from "@/lib/utils";
import { formatDuration as fmtDur } from "@/features/focus/format";
import { Repeat, Target, TrendingUp, BookOpen, Wallet, GraduationCap, Flame } from "lucide-react";

export default async function GrowthPage() {
  const period = resolvePeriod("month");
  const [personal, productivity, finance, areas, comparison, timeReport] = await Promise.all([
    getPersonalStats(period), getProductivityStats(period), getFinanceStats(period), getAreaProgress(period), getComparison(period), getTimeReports(period),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Evolução pessoal" description={`Seu desenvolvimento ao longo do tempo. Período ${period.start} – ${period.end}. Dados reais.`} />

      {/* produtividade */}
      <Section icon={<TrendingUp className="size-4" />} title="Produtividade">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Mini label="Tarefas concluídas" value={productivity.completed} />
          <Mini label="Taxa de conclusão" value={`${productivity.completionRate}%`} />
          <Mini label="Tempo registrado" value={fmtDur(timeReport.totalSec)} />
          <Mini label="Projetos concluídos" value={productivity.projectsCompleted} />
        </div>
        <p className="text-[11px] text-muted-foreground">vs período anterior: tarefas {comparison.tasks.current} → {comparison.tasks.previous}</p>
      </Section>

      {/* estudos */}
      <Section icon={<GraduationCap className="size-4" />} title="Estudos">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Mini label="Conhecimento criado" value={personal.knowledgeCreated} />
          <Mini label="Notas criadas" value={personal.notesCreated} />
          <Mini label="Tempo em estudo*" value="—" sub="registre sessões de foco com categoria" />
        </div>
      </Section>

      {/* hábitos */}
      <Section icon={<Repeat className="size-4" />} title="Hábitos">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Mini label="Consistência" value={`${personal.habitConsistency}%`} />
          <Mini label="Melhor sequência" value={personal.habitBestStreak} icon={<Flame className="size-4" />} />
          <Mini label="Rotinas ativas" value={personal.routinesActive} />
          <Mini label="Rotinas" value={`${personal.routineCompletion}%`} />
        </div>
      </Section>

      {/* metas */}
      <Section icon={<Target className="size-4" />} title="Metas">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Mini label="Metas ativas" value={personal.goalsActive} />
          <Mini label="Metas alcançadas" value={personal.goalsAchieved} />
          <Mini label="Progresso médio" value={`${personal.avgGoalProgress}%`} />
        </div>
      </Section>

      {/* finanças */}
      <Section icon={<Wallet className="size-4" />} title="Finanças">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Mini label="Receitas" value={formatCurrencyBRL(finance.income)} />
          <Mini label="Despesas" value={formatCurrencyBRL(finance.expense)} />
          <Mini label="Saldo" value={formatCurrencyBRL(finance.balance)} />
          <Mini label="Patrimônio" value={formatCurrencyBRL(finance.netWorth)} />
        </div>
      </Section>

      {/* áreas */}
      <Section icon={<BookOpen className="size-4" />} title="Áreas da vida">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{areas.length === 0 ? <p className="text-sm text-muted-foreground">Sem dados.</p> : areas.map((a) => <div key={a.name} className="rounded-lg border px-3 py-2 text-sm"><div className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ backgroundColor: a.color }} />{a.name}</div><p className="mt-1 text-[11px] text-muted-foreground">{a.tasksCompleted} tarefa(s) · {a.habitsDone} hábito(s)</p></div>)}</div>
      </Section>

      <p className="text-[11px] text-muted-foreground">* Não inventamos &quot;estudos&quot;: conhecimento/notas criados + tempo de foco registrado. Use <span className="underline">Modo Foco</span> com categoria para rastrear tempo de estudo.</p>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) { return <Card><CardHeader className="flex-row items-center gap-2 space-y-0 pb-3"><span className="text-primary">{icon}</span><CardTitle className="text-base">{title}</CardTitle></CardHeader><CardContent className="space-y-3">{children}</CardContent></Card>; }
function Mini({ label, value, sub, icon }: { label: string; value: React.ReactNode; sub?: string; icon?: React.ReactNode }) { return <div className="rounded-lg border px-3 py-2"><p className="inline-flex items-center gap-1 text-xs text-muted-foreground">{icon}{label}</p><p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>{sub ? <p className="text-[11px] text-muted-foreground">{sub}</p> : null}</div>; }
