import { BarChart3 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { resolvePeriod, type PeriodPreset } from "@/features/reports/period";
import { getProductivityStats, getPersonalStats, getFinanceStats, getComparison, getAreaProgress } from "@/features/reports/queries";
import { ReportsView } from "@/features/reports/components/reports-view";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const preset = (typeof sp.period === "string" ? sp.period : "month") as PeriodPreset;
  const customStart = typeof sp.start === "string" ? sp.start : undefined;
  const customEnd = typeof sp.end === "string" ? sp.end : undefined;
  const period = resolvePeriod(preset, customStart, customEnd);

  const [productivity, personal, finance, comparison, areas] = await Promise.all([
    getProductivityStats(period), getPersonalStats(period), getFinanceStats(period), getComparison(period), getAreaProgress(period),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Estatísticas e Relatórios" description="Análise da sua vida pessoal com dados reais. Compare períodos." action={<BarChart3 className="size-5 text-muted-foreground" />} />
      <ReportsView period={period} productivity={productivity} personal={personal} finance={finance} comparison={comparison} areas={areas} />
    </div>
  );
}
