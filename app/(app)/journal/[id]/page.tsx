import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatDateBR } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getJournalEntry } from "@/features/journal/queries";
import { JournalEditor } from "@/features/journal/components/journal-editor";
import { TagInput } from "@/features/tags/components/tag-input";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";

export default async function JournalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await getJournalEntry(id);
  if (!entry) notFound();
  const related = await getRelatedItems("journal", id);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/journal" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={entry.title || `Diário ${formatDateBR(entry.date)}`} description={formatDateBR(entry.date)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0"><JournalEditor entry={entry} /></div>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base">Tags</CardTitle></CardHeader><CardContent><TagInput entityType="journal" entityId={id} tags={entry.tags} /></CardContent></Card>
          <RelatedContent entityType="journal" entityId={id} related={related} />
        </div>
      </div>
    </div>
  );
}
