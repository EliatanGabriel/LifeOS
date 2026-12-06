import { PageHeader } from "@/components/shared/page-header";
import { getGoalsOverview, getAreasLite } from "@/features/goals/queries";
import { GoalsClient } from "@/features/goals/components/goals-client";
import { GoalsDashboard } from "@/features/goals/components/goals-dashboard";

export default async function GoalsPage() {
  const [overview, areas] = await Promise.all([getGoalsOverview(), getAreasLite()]);
  return (
    <div className="space-y-6">
      <PageHeader title="Metas" description="Defina objetivos claros, acompanhe progresso e conecte metas às suas ações." />
      <GoalsDashboard items={overview.items} stats={overview.stats} />
      <GoalsClient goals={overview.items} areas={areas} />
    </div>
  );
}
