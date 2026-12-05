import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatDateBR } from "@/lib/utils";
import { getNote, getFolders } from "@/features/notes/queries";
import { NoteEditor } from "@/features/notes/components/note-editor";
import { NoteMeta } from "@/features/notes/components/note-meta";
import { TagInput } from "@/features/tags/components/tag-input";
import { RelatedContent } from "@/features/relations/components/related-content";
import { getRelatedItems } from "@/features/relations/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const note = await getNote(id);
  if (!note) notFound();
  const [folders, related] = await Promise.all([getFolders(), getRelatedItems("note", id)]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/notes" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title="Editar nota" description={`Criada em ${formatDateBR(note.createdAt.slice(0, 10))} · última edição ${formatDateBR(note.updatedAt.slice(0, 10))}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <NoteMeta note={note} folders={folders} />
          <NoteEditor noteId={note.id} initialTitle={note.title} initialContent={note.content ?? ""} />
        </div>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base">Tags</CardTitle></CardHeader><CardContent><TagInput entityType="note" entityId={note.id} tags={note.tags} /></CardContent></Card>
          <RelatedContent entityType="note" entityId={note.id} related={related} />
        </div>
      </div>
    </div>
  );
}
