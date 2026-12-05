import { PageHeader } from "@/components/shared/page-header";
import { getGoals, getAreasLite } from "@/features/goals/queries";
import { GoalsClient } from "@/features/goals/components/goals-client";

export default async function GoalsPage() {
  const [goals, areas] = await Promise.all([getGoals(), getAreasLite()]);
  return (
    <div className="space-y-6">
      <PageHeader title="Metas" description="Defina objetivos claros, acompanhe progresso e conecte metas às suas ações." />
      <GoalsClient goals={goals} areas={areas} />
    </div>
  );
}
