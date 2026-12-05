import { Zap } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { getAutomations, getAutomationRuns, getAutomationStats, getAchievements } from "@/features/automations/queries";
import { AutomationsManager } from "@/features/automations/components/automations-manager";

export default async function AutomationsPage() {
  const [automations, runs, stats, achievements] = await Promise.all([getAutomations(), getAutomationRuns(undefined, 50), getAutomationStats(), getAchievements(10)]);
  return (
    <div className="space-y-6">
      <PageHeader title="Automações" description="Regras locais: QUANDO acontecer determinada situação, EXECUTAR uma ação. Sem serviços externos." action={<Zap className="size-5 text-muted-foreground" />} />
      <AutomationsManager automations={automations} runs={runs} stats={stats} achievements={achievements} />
    </div>
  );
}
