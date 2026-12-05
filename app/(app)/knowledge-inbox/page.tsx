import { PageHeader } from "@/components/shared/page-header";
import { getCaptures, getCaptureCounts } from "@/features/knowledge/queries";
import { KnowledgeCaptureForm } from "@/features/knowledge/components/knowledge-capture-form";
import { KnowledgeInboxList } from "@/features/knowledge/components/knowledge-inbox-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function KnowledgeInboxPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = (sp.status as "inbox" | "organized" | "archived") ?? "inbox";
  const [items, counts] = await Promise.all([getCaptures(status), getCaptureCounts()]);

  return (
    <div className="space-y-6">
      <PageHeader title="Inbox de conhecimento" description="Capture rápido. Organize depois. (Separada da Inbox de tarefas.)" />
      <Card><CardHeader><CardTitle className="text-base">Captura rápida</CardTitle></CardHeader><CardContent><KnowledgeCaptureForm /></CardContent></Card>
      <KnowledgeInboxList items={items} status={status} counts={counts} />
    </div>
  );
}
