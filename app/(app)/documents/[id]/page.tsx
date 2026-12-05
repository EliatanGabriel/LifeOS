import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatDateBR } from "@/lib/utils";
import { getDocument, getDocumentFiles, getDocumentCategories } from "@/features/documents/queries";
import { DocumentEditor } from "@/features/documents/components/document-editor";
import { DocumentFiles } from "@/features/documents/components/document-files";
import { TagInput } from "@/features/tags/components/tag-input";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doc = await getDocument(id);
  if (!doc) notFound();
  const [files, categories, related] = await Promise.all([getDocumentFiles(id), getDocumentCategories(), getRelatedItems("document", id)]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/documents" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={doc.title} description={`Criado ${formatDateBR(doc.createdAt.slice(0, 10))} · atualizado ${formatDateBR(doc.updatedAt.slice(0, 10))}`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <DocumentEditor doc={doc} categories={categories} />
          <DocumentFiles documentId={id} files={files} />
        </div>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base">Tags</CardTitle></CardHeader><CardContent><TagInput entityType="document" entityId={id} tags={doc.tags} /></CardContent></Card>
          <RelatedContent entityType="document" entityId={id} related={related} />
        </div>
      </div>
    </div>
  );
}
