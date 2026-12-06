import { PageHeader } from "@/components/shared/page-header";
import { resolvePeriod, type PeriodPreset } from "@/features/reports/period";
import { getTimeReports, getTimeEntriesInPeriod, getTasksForFocus, getProjectsLiteFocus, getCategoriesLiteFocus } from "@/features/focus/queries";
import { formatDuration } from "@/features/focus/format";
import { FocusMode } from "@/features/focus/components/focus-mode";
import { TimeReportView } from "@/features/focus/components/time-report";
import Link from "next/link";

const PRESETS: PeriodPreset[] = ["week", "month", "quarter", "year"];

export default async function FocusPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const preset = (typeof sp.period === "string" ? sp.period : "week") as PeriodPreset;
  const period = resolvePeriod(PRESETS.includes(preset) ? preset : "week");

  const [tasks, projects, categories, report, entries] = await Promise.all([
    getTasksForFocus(), getProjectsLiteFocus(), getCategoriesLiteFocus(), getTimeReports(period), getTimeEntriesInPeriod(period),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Modo Foco" description="Concentre-se, registre tempo e acompanhe produtividade. Dados reais." />
      <FocusMode tasks={tasks} projects={projects} categories={categories} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Registro de tempo &amp; relatórios</h2>
        <nav className="flex flex-wrap gap-1.5">{PRESETS.map((p) => <Link key={p} href={`/focus?period=${p}`} className={`rounded-lg border px-3 py-1.5 text-xs ${preset === p ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"}`}>{label(p)}</Link>)}</nav>
      </div>

      <TimeReportView report={report} entries={entries} />
      <p className="text-[11px] text-muted-foreground">Período {period.start} – {period.end} · total {formatDuration(report.totalSec)}. Relatórios também em <Link href="/reports" className="underline">Estatísticas</Link>.</p>
    </div>
  );
}

function label(p: PeriodPreset) { return p === "week" ? "Semana" : p === "month" ? "Mês" : p === "quarter" ? "Trimestre" : "Ano"; }
