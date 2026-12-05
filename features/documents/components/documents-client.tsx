"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Star, Search, FolderKanban, Folder, FolderPlus, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateBR, cn } from "@/lib/utils";
import { createDocumentAction, toggleDocumentFavoriteAction, createDocumentFolderAction, renameDocumentFolderAction, deleteDocumentFolderAction, moveDocumentAction } from "../actions";
import type { DocumentView } from "../queries";
import type { documentFolders } from "@/db/schema";

type DocFolder = typeof documentFolders.$inferSelect;

const CATEGORY_SUGGESTIONS = ["Informações acadêmicas", "Informações profissionais", "Certificados", "Cursos", "Anotações de trabalho", "Referências importantes", "Documentações de projetos", "Pessoal", "Finanças"];

export function DocumentsClient({ documents, categories, folders, active }: { documents: DocumentView[]; categories: string[]; folders: DocFolder[]; active: { q: string | null; category: string | null; tag: string | null; favorite: string | null; folder: string | null } }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [q, setQ] = useState(active.q ?? "");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");

  const nav = (params: Record<string, string | null>) => {
    const url = new URLSearchParams();
    const merged = { q: active.q, category: active.category, tag: active.tag, favorite: active.favorite, folder: active.folder, ...params };
    for (const [k, v] of Object.entries(merged)) if (v) url.set(k, v);
    router.push(`/documents${url.toString() ? `?${url}` : ""}`);
  };

  const act = (fn: () => Promise<unknown>) => startTransition(async () => { await fn(); router.refresh(); });

  const create = () => {
    if (!title.trim()) return;
    const fd = new FormData(); fd.set("title", title.trim()); fd.set("category", category);
    startTransition(async () => { const r = await createDocumentAction(fd); if (r.ok && r.id) router.push(`/documents/${r.id}`); });
  };

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      {/* folders */}
      <aside className="space-y-1">
        <p className="px-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Pastas</p>
        <FolderLink label="Todos" active={!active.folder} onClick={() => nav({ folder: null })} icon={FileText} />
        <FolderLink label="Sem pasta" active={active.folder === "none"} onClick={() => nav({ folder: "none" })} icon={Folder} />
        {folders.map((f) => (
          <div key={f.id} className="group flex items-center rounded-md hover:bg-accent/60">
            {renaming === f.id ? (
              <div className="flex flex-1 items-center gap-1 px-1 py-0.5">
                <Input value={renameVal} onChange={(e) => setRenameVal(e.target.value)} className="h-8" autoFocus onKeyDown={(e) => { if (e.key === "Enter") { act(() => renameDocumentFolderAction(f.id, renameVal)); setRenaming(null); } if (e.key === "Escape") setRenaming(null); }} />
                <button onClick={() => { act(() => renameDocumentFolderAction(f.id, renameVal)); setRenaming(null); }} className="text-muted-foreground"><Check className="size-4" /></button>
              </div>
            ) : (
              <>
                <button onClick={() => nav({ folder: f.id })} className={cn("flex flex-1 items-center gap-2 px-2 py-1.5 text-sm", active.folder === f.id ? "font-medium" : "text-muted-foreground")}><Folder className="size-4" />{f.name}</button>
                <div className="flex items-center gap-0.5 pr-1 opacity-0 group-hover:opacity-100">
                  <button aria-label="Renomear" onClick={() => { setRenaming(f.id); setRenameVal(f.name); }} className="p-1 text-muted-foreground hover:text-foreground"><FolderKanban className="size-3.5" /></button>
                  <button aria-label="Excluir pasta" onClick={() => { if (confirm("Excluir pasta? Os documentos serão movidos para 'Sem pasta'.")) act(() => deleteDocumentFolderAction(f.id)); }} className="p-1 text-muted-foreground hover:text-destructive"><X className="size-3.5" /></button>
                </div>
              </>
            )}
          </div>
        ))}
        <div className="pt-1">
          {creatingFolder ? (
            <div className="flex items-center gap-1 px-1">
              <Input value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="Nome da pasta" className="h-8" autoFocus onKeyDown={(e) => { if (e.key === "Enter" && folderName.trim()) { act(() => createDocumentFolderAction(folderName.trim())); setFolderName(""); setCreatingFolder(false); } if (e.key === "Escape") setCreatingFolder(false); }} />
              <button onClick={() => { if (folderName.trim()) act(() => createDocumentFolderAction(folderName.trim())); setFolderName(""); setCreatingFolder(false); }} className="text-muted-foreground"><Check className="size-4" /></button>
            </div>
          ) : <button onClick={() => setCreatingFolder(true)} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent/60"><FolderPlus className="size-4" />Nova pasta</button>}
        </div>
      </aside>

      <div className="min-w-0 space-y-4">
        <Card><CardContent className="space-y-2 p-4">
          {!creating ? <Button variant="outline" onClick={() => setCreating(true)}><Plus className="size-4" />Novo documento</Button> : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título do documento" className="flex-1" autoFocus onKeyDown={(e) => { if (e.key === "Enter") create(); }} />
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Categoria" list="doc-cats" className="sm:w-56" />
              <datalist id="doc-cats">{[...new Set([...categories, ...CATEGORY_SUGGESTIONS])].map((c) => <option key={c} value={c} />)}</datalist>
              <Button onClick={create} disabled={pending || !title.trim()}>Criar</Button>
              <Button variant="ghost" onClick={() => setCreating(false)}>Cancelar</Button>
            </div>
          )}
        </CardContent></Card>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar documentos..." className="pl-8" onKeyDown={(e) => { if (e.key === "Enter") nav({ q: q.trim() || null }); }} />
          </div>
          <select value={active.category ?? ""} onChange={(e) => nav({ category: e.target.value || null })} className="h-9 rounded-md border bg-background px-2 text-sm">
            <option value="">Todas as categorias</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <Button variant={active.favorite === "1" ? "default" : "outline"} size="sm" onClick={() => nav({ favorite: active.favorite === "1" ? null : "1" })}><Star className="size-4" />Favoritos</Button>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <FileText className="mx-auto mb-3 size-8 text-muted-foreground/60" />
            <p className="text-sm font-medium">Nenhum documento</p>
            <p className="mt-1 text-sm text-muted-foreground">Crie um documento e anexe arquivos.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {documents.map((d) => (
              <Card key={d.id}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/documents/${d.id}`} className="font-semibold hover:underline">{d.title}</Link>
                    <button aria-label="Favoritar" onClick={() => act(() => toggleDocumentFavoriteAction(d.id))} className="text-muted-foreground hover:text-amber-500"><Star className={d.isFavorite ? "size-4 fill-amber-400 text-amber-500" : "size-4"} /></button>
                  </div>
                  {d.category && <Badge variant="secondary" className="text-[10px]"><FolderKanban className="mr-1 size-3" />{d.category}</Badge>}
                  <p className="line-clamp-2 text-xs text-muted-foreground">{d.description || "Sem descrição"}</p>
                  {d.tags.length > 0 && <div className="flex flex-wrap gap-1">{d.tags.slice(0, 4).map((t) => <span key={t.taggingId} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">#{t.name}</span>)}</div>}
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-muted-foreground">{formatDateBR(d.updatedAt.slice(0, 10))}</p>
                    <select aria-label="Mover para pasta" value={d.folderId ?? ""} onChange={(e) => act(() => moveDocumentAction(d.id, e.target.value || null))} className="max-w-[120px] rounded border bg-background px-1 py-0.5 text-[10px] text-muted-foreground">
                      <option value="">Sem pasta</option>
                      {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FolderLink({ label, active, onClick, icon: Icon }: { label: string; active: boolean; onClick: () => void; icon: React.ElementType }) {
  return <button onClick={onClick} className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm", active ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}><Icon className="size-4" />{label}</button>;
}
