import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { getInsights } from "@/features/insights/queries";
import { InsightsList } from "@/features/insights/components/insights-list";

export default async function InsightsPage() {
  const insights = await getInsights({ includeDismissed: true });
  return (
    <div className="space-y-6">
      <PageHeader title="Insights" description="Análises baseadas nos seus dados reais. Regras e cálculos locais, sem IA externa. Nada é inventado; só sugerimos quando há dados suficientes." action={<Sparkles className="size-5 text-muted-foreground" />} />
      <InsightsList insights={insights} />
    </div>
  );
}
