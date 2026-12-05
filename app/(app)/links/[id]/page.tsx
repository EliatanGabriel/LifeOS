import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLink } from "@/features/links/queries";
import { LinkDetailEditor } from "@/features/links/components/link-detail-editor";
import { TagInput } from "@/features/tags/components/tag-input";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";

export default async function LinkDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const link = await getLink(id);
  if (!link) notFound();
  const related = await getRelatedItems("link", id);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/links" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={link.title || link.url} description={<a href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline">{link.url}<ExternalLink className="size-3" /></a>} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0"><LinkDetailEditor link={link} /></div>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base">Tags</CardTitle></CardHeader><CardContent><TagInput entityType="link" entityId={id} tags={link.tags} /></CardContent></Card>
          <RelatedContent entityType="link" entityId={id} related={related} />
        </div>
      </div>
    </div>
  );
}
