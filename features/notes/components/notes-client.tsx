"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search, Star, Pin, Archive, Copy, Trash2, Folder, FolderPlus, Pencil, Check, X, MoreHorizontal, Inbox as InboxIcon, ChevronRight, NotebookPen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatDateBR } from "@/lib/utils";
import {
  toggleNoteFavoriteAction, toggleNotePinnedAction, toggleNoteArchivedAction, duplicateNoteAction, deleteNoteAction, moveNoteAction,
  createFolderAction, renameFolderAction, deleteFolderAction, toggleFolderFavoriteAction, setNoteColorAction as setColor,
} from "../actions";
import type { NoteWithTags } from "../queries";
import { stripHtml } from "../utils";
import type { noteFolders } from "@/db/schema";

type Folder = typeof noteFolders.$inferSelect;

const NOTE_COLORS = ["#64748b", "#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6"];

export function NotesClient({ notes, folders, active }: { notes: NoteWithTags[]; folders: Folder[]; active: { folder: string | null; tag: string | null; q: string | null; view: string | null } }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(active.q ?? "");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolder, setNewFolder] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");

  const nav = (params: Record<string, string | null>) => {
    const url = new URLSearchParams();
    const merged = { folder: active.folder, tag: active.tag, q: active.q, view: active.view, ...params };
    for (const [k, v] of Object.entries(merged)) if (v) url.set(k, v);
    router.push(`/notes${url.toString() ? `?${url}` : ""}`);
  };

  const act = (fn: () => Promise<unknown>) => startTransition(async () => { await fn(); router.refresh(); });

  const folderById = new Map(folders.map((f) => [f.id, f]));
  const rootFolders = folders.filter((f) => !f.parentId);
  const childrenOf = (id: string) => folders.filter((f) => f.parentId === id);

  return (
    <div className="grid gap-6 md:grid-cols-[240px_1fr]">
      {/* Folders */}
      <aside className="space-y-3">
        <div className="space-y-1">
          <FolderLink label="Todas as notas" href="/notes" active={!active.folder && !active.view} icon={NotebookPen} />
          <FolderLink label="Sem pasta" href="/notes?folder=none" active={active.folder === "none"} icon={InboxIcon} />
          <FolderLink label="Favoritas" href="/notes?view=favorites" active={active.view === "favorites"} icon={Star} />
          <FolderLink label="Fixadas" href="/notes?view=pinned" active={active.view === "pinned"} icon={Pin} />
          <FolderLink label="Arquivadas" href="/notes?view=archived" active={active.view === "archived"} icon={Archive} />
        </div>

        <div className="space-y-1 pt-2">
          <div className="flex items-center justify-between px-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Pastas</p>
            <button type="button" onClick={() => setCreatingFolder(true)} className="text-muted-foreground hover:text-foreground" aria-label="Nova pasta"><FolderPlus className="size-4" /></button>
          </div>

          {creatingFolder && (
            <div className="flex items-center gap-1 px-1">
              <Input value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder="Nome da pasta" className="h-8" autoFocus
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (newFolder.trim()) act(async () => { await createFolderAction(newFolder.trim()); setNewFolder(""); setCreatingFolder(false); }); } if (e.key === "Escape") setCreatingFolder(false); }} />
              <button type="button" onClick={() => { if (newFolder.trim()) act(async () => { await createFolderAction(newFolder.trim()); setNewFolder(""); setCreatingFolder(false); }); }} className="text-muted-foreground hover:text-foreground"><Check className="size-4" /></button>
              <button type="button" onClick={() => setCreatingFolder(false)} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
            </div>
          )}

          {rootFolders.length === 0 && !creatingFolder && <p className="px-2 text-xs text-muted-foreground">Nenhuma pasta.</p>}
          {rootFolders.map((f) => (
            <FolderNode key={f.id} folder={f} subfolders={childrenOf(f.id)} active={active.folder === f.id}
              renaming={renaming} renameVal={renameVal} setRenaming={setRenaming} setRenameVal={setRenameVal}
              onNav={() => nav({ folder: f.id, view: null })}
              onRename={(name) => act(async () => { await renameFolderAction(f.id, name); setRenaming(null); })}
              onDelete={() => act(async () => { await deleteFolderAction(f.id); })}
              onToggleFav={() => act(async () => { await toggleFolderFavoriteAction(f.id); })}
              onNewSub={(name) => act(async () => { await createFolderAction(name, f.id); })}
              pending={pending}
              folderById={folderById}
            />
          ))}
          {folders.filter((f) => f.isFavorite).length > 0 && (
            <div className="pt-2">
              <p className="px-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Pastas favoritas</p>
              {folders.filter((f) => f.isFavorite).map((f) => <FolderLink key={`fav-${f.id}`} label={f.name} href={`/notes?folder=${f.id}`} active={active.folder === f.id} icon={Star} />)}
            </div>
          )}
        </div>
      </aside>

      {/* Notes */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar notas..." className="pl-8"
              onKeyDown={(e) => { if (e.key === "Enter") nav({ q: q.trim() || null }); }} />
          </div>
          {(active.q || active.tag) && <Button variant="ghost" size="sm" onClick={() => { setQ(""); nav({ q: null, tag: null }); }}>Limpar filtros</Button>}
          {active.tag && <Badge variant="secondary">tag: {active.tag}</Badge>}
        </div>

        {notes.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <NotebookPenIcon />
            <p className="text-sm font-medium">Nenhuma nota aqui</p>
            <p className="mt-1 text-sm text-muted-foreground">Crie uma nota rápida ou registre um documento completo.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {notes.map((n) => <NoteCard key={n.id} note={n} folders={folders} pending={pending} act={act} onNav={nav} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function FolderLink({ label, href, active, icon: Icon }: { label: string; href: string; active: boolean; icon: React.ElementType }) {
  return <Link href={href} className={cn("flex items-center gap-2 rounded-md px-2 py-1.5 text-sm", active ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}><Icon className="size-4" />{label}</Link>;
}

function FolderNode({ folder, subfolders, active, renaming, renameVal, setRenaming, setRenameVal, onNav, onRename, onDelete, onToggleFav, onNewSub, pending }: {
  folder: Folder; subfolders: Folder[]; active: boolean; renaming: string | null; renameVal: string;
  setRenaming: (v: string | null) => void; setRenameVal: (v: string) => void; onNav: () => void; onRename: (name: string) => void;
  onDelete: () => void; onToggleFav: () => void; onNewSub: (name: string) => void; pending: boolean; folderById: Map<string, Folder>;
}) {
  const [subName, setSubName] = useState("");
  const [addingSub, setAddingSub] = useState(false);
  const isRenaming = renaming === folder.id;

  return (
    <div>
      {isRenaming ? (
        <div className="flex items-center gap-1 px-1 py-0.5">
          <Input value={renameVal} onChange={(e) => setRenameVal(e.target.value)} className="h-8" autoFocus
            onKeyDown={(e) => { if (e.key === "Enter") onRename(renameVal); if (e.key === "Escape") setRenaming(null); }} />
          <button type="button" onClick={() => onRename(renameVal)} className="text-muted-foreground hover:text-foreground"><Check className="size-4" /></button>
          <button type="button" onClick={() => setRenaming(null)} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
        </div>
      ) : (
        <div className={cn("group flex items-center rounded-md", active ? "bg-accent" : "hover:bg-accent/60")}>
          <button type="button" onClick={onNav} className={cn("flex flex-1 items-center gap-2 px-2 py-1.5 text-sm", active ? "font-medium text-accent-foreground" : "text-muted-foreground")}>
            <Folder className="size-4" />{folder.name}
          </button>
          <div className="flex items-center gap-0.5 pr-1 opacity-0 group-hover:opacity-100">
            <button type="button" onClick={onToggleFav} aria-label="Favoritar pasta" className="p-1 text-muted-foreground hover:text-amber-500"><Star className={cn("size-3.5", folder.isFavorite && "fill-amber-400 text-amber-500")} /></button>
            <button type="button" onClick={() => { setRenaming(folder.id); setRenameVal(folder.name); }} aria-label="Renomear" className="p-1 text-muted-foreground hover:text-foreground"><Pencil className="size-3.5" /></button>
            <button type="button" onClick={() => setAddingSub(true)} aria-label="Nova subpasta" className="p-1 text-muted-foreground hover:text-foreground"><FolderPlus className="size-3.5" /></button>
            <button type="button" onClick={onDelete} aria-label="Excluir pasta" className="p-1 text-muted-foreground hover:text-destructive" disabled={pending}><Trash2 className="size-3.5" /></button>
          </div>
        </div>
      )}
      {addingSub && (
        <div className="ml-4 flex items-center gap-1 py-0.5">
          <Input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subpasta" className="h-8" autoFocus
            onKeyDown={(e) => { if (e.key === "Enter") { if (subName.trim()) onNewSub(subName.trim()); setSubName(""); setAddingSub(false); } if (e.key === "Escape") setAddingSub(false); }} />
          <button type="button" onClick={() => { if (subName.trim()) onNewSub(subName.trim()); setSubName(""); setAddingSub(false); }} className="text-muted-foreground hover:text-foreground"><Check className="size-4" /></button>
        </div>
      )}
      {subfolders.length > 0 && (
        <div className="ml-4 space-y-1 border-l pl-1">
          {subfolders.map((c) => (
            <FolderLink key={c.id} label={c.name} href={`/notes?folder=${c.id}`} active={false} icon={ChevronRight} />
          ))}
        </div>
      )}
    </div>
  );
}

function NoteCard({ note, folders, pending, act, onNav }: { note: NoteWithTags; folders: Folder[]; pending: boolean; act: (fn: () => Promise<unknown>) => void; onNav: (p: Record<string, string | null>) => void }) {
  const preview = stripHtml(note.content).slice(0, 140);
  const folder = note.folderId ? folders.find((f) => f.id === note.folderId) : null;
  const [menu, setMenu] = useState(false);

  return (
    <Card className="flex flex-col" style={note.color ? { borderTopColor: note.color, borderTopWidth: 3 } : undefined}>
      <CardContent className="flex flex-1 flex-col p-4">
        <Link href={`/notes/${note.id}`} className="space-y-1">
          <h3 className="truncate text-sm font-semibold">{note.title || "Nota sem título"}</h3>
          <p className="line-clamp-3 text-xs text-muted-foreground">{preview || "Nota vazia"}</p>
        </Link>
        {note.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {note.tags.slice(0, 4).map((t) => <button key={t.taggingId} onClick={() => onNav({ tag: t.name })} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-accent">#{t.name}</button>)}
          </div>
        )}
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            {note.isPinned && <Pin className="size-3" />}
            {folder && <span className="inline-flex items-center gap-1"><Folder className="size-3" />{folder.name}</span>}
            <span>{formatDateBR(note.updatedAt.slice(0, 10))}</span>
          </div>
          <div className="flex items-center gap-0.5">
            <IconBtn label="Favoritar" onClick={() => act(() => toggleNoteFavoriteAction(note.id))} disabled={pending} active={note.isFavorite}><Star className={cn("size-3.5", note.isFavorite && "fill-amber-400 text-amber-500")} /></IconBtn>
            <IconBtn label="Fixar" onClick={() => act(() => toggleNotePinnedAction(note.id))} disabled={pending} active={note.isPinned}><Pin className="size-3.5" /></IconBtn>
            <div className="relative">
              <IconBtn label="Mais" onClick={() => setMenu((v) => !v)}><MoreHorizontal className="size-3.5" /></IconBtn>
              {menu && (
                <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border bg-popover p-1 shadow-md" onMouseLeave={() => setMenu(false)}>
                  <MenuItem icon={Copy} label="Duplicar" onClick={() => { setMenu(false); act(() => duplicateNoteAction(note.id)); }} />
                  <MenuItem icon={Archive} label={note.isArchived ? "Desarquivar" : "Arquivar"} onClick={() => { setMenu(false); act(() => toggleNoteArchivedAction(note.id)); }} />
                  <div className="px-2 py-1 text-[10px] uppercase text-muted-foreground">Mover para pasta</div>
                  <div className="max-h-32 overflow-y-auto">
                    <MenuItem icon={InboxIcon} label="Sem pasta" onClick={() => { setMenu(false); act(() => moveNoteAction(note.id, null)); }} />
                    {folders.map((f) => <MenuItem key={f.id} icon={Folder} label={f.name} onClick={() => { setMenu(false); act(() => moveNoteAction(note.id, f.id)); }} />)}
                  </div>
                  <div className="my-1 border-t" />
                  <MenuItem icon={Trash2} label="Excluir" danger onClick={() => { setMenu(false); if (confirm("Excluir esta nota?")) act(() => deleteNoteAction(note.id)); }} />
                </div>
              )}
            </div>
          </div>
        </div>
        {/* color swatches */}
        <div className="mt-2 flex flex-wrap gap-1 opacity-0 transition group-hover:opacity-100">
          {NOTE_COLORS.slice(0, 8).map((c) => <button key={c} aria-label="cor" onClick={() => act(() => setColor(note.id, c))} className="size-3 rounded-full border" style={{ backgroundColor: c }} />)}
        </div>
      </CardContent>
    </Card>
  );
}

function IconBtn({ children, label, onClick, disabled, active }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; active?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className={cn("rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50", active && "text-amber-500")}>{children}</button>;
}
function MenuItem({ icon: Icon, label, onClick, danger }: { icon: React.ElementType; label: string; onClick: () => void; danger?: boolean }) {
  return <button type="button" onClick={onClick} className={cn("flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent", danger && "text-destructive")}><Icon className="size-3.5" />{label}</button>;
}
function NotebookPenIcon() { return <NotebookPen className="mx-auto mb-3 size-8 text-muted-foreground/60" />; }
