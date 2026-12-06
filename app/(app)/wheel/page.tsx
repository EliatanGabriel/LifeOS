import { PageHeader } from "@/components/shared/page-header";
import { getAreas } from "@/features/areas/queries";
import { ensureDefaultAreasAction } from "@/features/areas/actions";
import { getWheelAssessments } from "@/features/planning/queries";
import { WheelClient } from "@/features/planning/components/wheel-client";
import { WheelSmartPanel } from "@/features/wheel/components/wheel-smart-panel";
import { getWheelSmartView } from "@/features/wheel/queries";
import { db } from "@/db";
import { wheelScores } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function WheelPage() {
  await ensureDefaultAreasAction();
  const [areas, assessments] = await Promise.all([getAreas(), getWheelAssessments()]);
  const scores = db.select().from(wheelScores).all();
  const smart = await getWheelSmartView();
  const { getWheelScoreHistory } = await import("@/features/wheel/queries");
  const wheelHistoryEntries = await Promise.all(smart.map(async (v) => ({ areaId: v.areaId, items: await getWheelScoreHistory(v.areaId, 8) })));
  return (
    <div className="space-y-6">
      <PageHeader title="Roda da Vida" description="Avalie os pilares da sua vida e acompanhe sua evolução." />
      <WheelSmartPanel views={smart} history={wheelHistoryEntries} />
      <WheelClient areas={areas} assessments={assessments} scores={scores} smart={smart.map((v) => ({ areaId: v.areaId, areaName: v.areaName, score100: v.score100, color: v.color }))} />
    </div>
  );
}
