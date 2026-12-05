"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Pin, Archive, Copy, Trash2, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toggleNoteFavoriteAction, toggleNotePinnedAction, toggleNoteArchivedAction, duplicateNoteAction, deleteNoteAction, moveNoteAction, setNoteColorAction } from "../actions";
import type { NoteWithTags } from "../queries";
import type { noteFolders } from "@/db/schema";

type Folder = typeof noteFolders.$inferSelect;
const NOTE_COLORS = ["#64748b", "#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6"];

export function NoteMeta({ note, folders }: { note: NoteWithTags; folders: Folder[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const act = (fn: () => Promise<unknown>) => startTransition(async () => { await fn(); router.refresh(); });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => act(() => toggleNoteFavoriteAction(note.id))} className={cn(note.isFavorite && "text-amber-500")}>
        <Star className={cn("size-4", note.isFavorite && "fill-amber-400")} />{note.isFavorite ? "Favorita" : "Favoritar"}
      </Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => act(() => toggleNotePinnedAction(note.id))} className={cn(note.isPinned && "text-primary")}>
        <Pin className="size-4" />{note.isPinned ? "Fixada" : "Fixar"}
      </Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => act(() => toggleNoteArchivedAction(note.id))}>
        <Archive className="size-4" />{note.isArchived ? "Desarquivar" : "Arquivar"}
      </Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={async () => { const r = await duplicateNoteAction(note.id); if (r.ok && r.id) router.push(`/notes/${r.id}`); }}>
        <Copy className="size-4" />Duplicar
      </Button>

      <div className="flex items-center gap-1.5">
        <Folder className="size-4 text-muted-foreground" />
        <Select value={note.folderId ?? "__none"} onValueChange={(v) => act(() => moveNoteAction(note.id, v === "__none" ? null : v))}>
          <SelectTrigger className="h-8 w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__none">Sem pasta</SelectItem>
            {folders.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-1">
        {NOTE_COLORS.map((c) => <button key={c} type="button" aria-label="Cor da nota" onClick={() => act(() => setNoteColorAction(note.id, c))} className={cn("size-5 rounded-full border", note.color === c && "ring-2 ring-offset-1 ring-primary")} style={{ backgroundColor: c }} />)}
      </div>

      <Button variant="ghost" size="sm" className="text-destructive" disabled={pending} onClick={() => { if (confirm("Excluir esta nota?")) startTransition(async () => { await deleteNoteAction(note.id); router.push("/notes"); }); }}>
        <Trash2 className="size-4" />Excluir
      </Button>
    </div>
  );
}
