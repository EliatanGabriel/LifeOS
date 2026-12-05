import { PageHeader } from "@/components/shared/page-header";
import { getRoutines } from "@/features/routines/queries";
import { RoutinesClient } from "@/features/routines/components/routines-client";

export default async function RoutinesPage() {
  const routines = await getRoutines();
  return (
    <div className="space-y-6">
      <PageHeader title="Rotinas" description="Crie rotinas e execute com consistência." />
      <RoutinesClient routines={routines} />
    </div>
  );
}
