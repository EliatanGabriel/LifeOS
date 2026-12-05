import { NotebookPen } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getNotes, getFolders } from "@/features/notes/queries";
import { createNoteAction } from "@/features/notes/actions";
import { NotesClient } from "@/features/notes/components/notes-client";
import { redirect } from "next/navigation";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; tag?: string; q?: string; view?: string }>;
}) {
  const sp = await searchParams;
  const archived = sp.view === "archived";
  const folderId = sp.folder === "none" ? null : sp.folder; // null = no folder; undefined = all

  const [notes, folders] = await Promise.all([
    getNotes({ query: sp.q, folderId, tag: sp.tag, archived, favorite: sp.view === "favorites", pinned: sp.view === "pinned" }),
    getFolders(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notas"
        description="Sua memória digital. Anote ideias, organize em pastas e encontre depois."
        action={
          <form action={async () => { "use server"; const r = await createNoteAction({ folderId: typeof folderId === "string" ? folderId : null }); if (r.ok && r.id) redirect(`/notes/${r.id}`); }}>
            <Button type="submit"><NotebookPen className="size-4" />Nova nota</Button>
          </form>
        }
      />
      <NotesClient notes={notes} folders={folders} active={{ folder: sp.folder ?? null, tag: sp.tag ?? null, q: sp.q ?? null, view: sp.view ?? null }} />
    </div>
  );
}
