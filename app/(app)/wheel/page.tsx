import { PageHeader } from "@/components/shared/page-header";
import { getAreas } from "@/features/areas/queries";
import { ensureDefaultAreasAction } from "@/features/areas/actions";
import { getWheelAssessments } from "@/features/planning/queries";
import { WheelClient } from "@/features/planning/components/wheel-client";
import { db } from "@/db";
import { wheelScores } from "@/db/schema";

export default async function WheelPage() {
  await ensureDefaultAreasAction();
  const [areas, assessments] = await Promise.all([getAreas(), getWheelAssessments()]);
  const scores = db.select().from(wheelScores).all();
  return (
    <div className="space-y-6">
      <PageHeader title="Roda da Vida" description="Avalie os pilares da sua vida e acompanhe sua evolução." />
      <WheelClient areas={areas} assessments={assessments} scores={scores} />
    </div>
  );
}
