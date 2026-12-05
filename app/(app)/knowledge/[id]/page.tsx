import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatDateBR } from "@/lib/utils";
import { getKnowledgePage, getKnowledgeCategories } from "@/features/knowledge/queries";
import { KnowledgeEditor } from "@/features/knowledge/components/knowledge-editor";
import { TagInput } from "@/features/tags/components/tag-input";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function KnowledgeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = await getKnowledgePage(id);
  if (!page) notFound();
  const [categories, related] = await Promise.all([getKnowledgeCategories(), getRelatedItems("knowledge", id)]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/knowledge" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={page.title} description={`Criado ${formatDateBR(page.createdAt.slice(0, 10))} · atualizado ${formatDateBR(page.updatedAt.slice(0, 10))}`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0"><KnowledgeEditor page={page} categories={categories} /></div>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base">Tags</CardTitle></CardHeader><CardContent><TagInput entityType="knowledge" entityId={page.id} tags={page.tags} /></CardContent></Card>
          <RelatedContent entityType="knowledge" entityId={page.id} related={related} />
        </div>
      </div>
    </div>
  );
}
