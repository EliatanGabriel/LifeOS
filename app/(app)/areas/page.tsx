import { PageHeader } from "@/components/shared/page-header";
import { getAreas, getAreaStats } from "@/features/areas/queries";
import { ensureDefaultAreasAction } from "@/features/areas/actions";
import { AreasClient } from "@/features/areas/components/areas-client";

export default async function AreasPage() {
  await ensureDefaultAreasAction();
  const areas = await getAreas();
  const statsEntries = await Promise.all(areas.map(async (a) => [a.id, await getAreaStats(a.id)] as const));
  const stats = Object.fromEntries(statsEntries);
  return (
    <div className="space-y-6">
      <PageHeader title="Áreas da Vida" description="Organize os pilares da sua vida e acompanhe seu equilíbrio." />
      <AreasClient areas={areas} stats={stats} />
    </div>
  );
}
