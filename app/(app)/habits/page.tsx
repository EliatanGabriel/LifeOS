import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { getHabitDashboard } from "@/features/habits/queries";
import { getAreasLite } from "@/features/goals/queries";
import { getGoals } from "@/features/goals/queries";
import { getCategories } from "@/features/categories/queries";
import { HabitsClient } from "@/features/habits/components/habits-client";
import { todayISO } from "@/lib/utils";

export default async function HabitsPage() {
  const [dash, areas, goals, categories] = await Promise.all([getHabitDashboard(), getAreasLite(), getGoals(), getCategories()]);
  const today = todayISO();
  return (
    <div className="space-y-6">
      <PageHeader title="Hábitos" description="Construa consistência com acompanhamento diário e histórico." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Hábitos de hoje</p><p className="mt-2 text-3xl font-semibold">{dash.todayTotal}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Concluídos hoje</p><p className="mt-2 text-3xl font-semibold">{dash.doneTodayCount}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Taxa de hoje</p><p className="mt-2 text-3xl font-semibold">{dash.rate}%</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Ativos</p><p className="mt-2 text-3xl font-semibold">{dash.items.filter(i=>i.habit.status==="active").length}</p></CardContent></Card>
      </div>
      <HabitsClient items={dash.items} areas={areas} goals={goals.map(g=>({id:g.goal.id,name:g.goal.title}))} categories={categories} today={today} />
    </div>
  );
}
