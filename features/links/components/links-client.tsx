"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Link2, Plus, Star, Archive, Search, FolderKanban, ExternalLink, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { createLinkAction, toggleLinkFavoriteAction, toggleLinkArchivedAction, deleteLinkAction, fetchLinkMetadataAction } from "../actions";
import type { LinkView } from "../queries";

const CATEGORY_SUGGESTIONS = ["Estudos", "Programação", "Trabalho", "Ferramentas", "Finanças", "Entretenimento", "Referências"];

export function LinksClient({ links, categories, active }: { links: LinkView[]; categories: string[]; active: { q: string | null; category: string | null; tag: string | null; favorite: string | null; archived: string | null } }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState(active.q ?? "");

  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [metaMsg, setMetaMsg] = useState<string | null>(null);

  const nav = (params: Record<string, string | null>) => {
    const usp = new URLSearchParams();
    const merged = { q: active.q, category: active.category, tag: active.tag, favorite: active.favorite, archived: active.archived, ...params };
    for (const [k, v] of Object.entries(merged)) if (v) usp.set(k, v);
    router.push(`/links${usp.toString() ? `?${usp}` : ""}`);
  };

  const autoFetch = async () => {
    if (!url.trim()) return;
    setFetchingMeta(true); setMetaMsg(null);
    const r = await fetchLinkMetadataAction(url.trim());
    if (r.ok) { if (r.title) setTitle(r.title); if (r.description) setDescription(r.description); setMetaMsg(r.title ? "Metadados obtidos." : "Não encontramos metadados; preencha manualmente."); }
    else setMetaMsg(r.error);
    setFetchingMeta(false);
  };

  const create = () => {
    if (!url.trim()) return;
    const fd = new FormData();
    fd.set("url", url.trim()); fd.set("title", title); fd.set("description", description); fd.set("category", category); fd.set("notes", notes);
    startTransition(async () => { const r = await createLinkAction(fd); if (r.ok) { setUrl(""); setTitle(""); setDescription(""); setCategory(""); setNotes(""); setCreating(false); router.refresh(); } });
  };

  return (
    <div className="space-y-4">
      <Card><CardContent className="p-4">
        {!creating ? <Button variant="outline" onClick={() => setCreating(true)}><Plus className="size-4" />Salvar link</Button> : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="flex-1" autoFocus />
              <Button variant="outline" onClick={autoFetch} disabled={fetchingMeta || !url.trim()}><Sparkles className="size-4" />{fetchingMeta ? "Buscando..." : "Obter título"}</Button>
            </div>
            {metaMsg && <p className="text-xs text-muted-foreground">{metaMsg}</p>}
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" />
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descrição" />
            <div className="flex gap-2">
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Categoria" list="link-cats" className="flex-1" />
              <datalist id="link-cats">{[...new Set([...categories, ...CATEGORY_SUGGESTIONS])].map((c) => <option key={c} value={c} />)}</datalist>
            </div>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observações" rows={2} className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
            <div className="flex gap-2"><Button onClick={create} disabled={pending || !url.trim()}>Salvar</Button><Button variant="ghost" onClick={() => setCreating(false)}>Cancelar</Button></div>
          </div>
        )}
      </CardContent></Card>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]"><Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar links..." className="pl-8" onKeyDown={(e) => { if (e.key === "Enter") nav({ q: q.trim() || null }); }} /></div>
        <select value={active.category ?? ""} onChange={(e) => nav({ category: e.target.value || null })} className="h-9 rounded-md border bg-background px-2 text-sm"><option value="">Todas as categorias</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <Button variant={active.favorite === "1" ? "default" : "outline"} size="sm" onClick={() => nav({ favorite: active.favorite === "1" ? null : "1" })}><Star className="size-4" />Favoritos</Button>
        <Button variant={active.archived === "1" ? "default" : "outline"} size="sm" onClick={() => nav({ archived: active.archived === "1" ? null : "1" })}><Archive className="size-4" />Arquivados</Button>
      </div>

      {links.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center"><Link2 className="mx-auto mb-3 size-8 text-muted-foreground/60" /><p className="text-sm font-medium">Nenhum link</p><p className="mt-1 text-sm text-muted-foreground">Salve URLs interessantes para consultar depois.</p></div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {links.map((l) => (
            <Card key={l.id}><CardContent className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/links/${l.id}`} className="font-semibold hover:underline">{l.title || l.url}</Link>
                <button aria-label="Favoritar" onClick={() => startTransition(async () => { await toggleLinkFavoriteAction(l.id); router.refresh(); })} className="text-muted-foreground hover:text-amber-500"><Star className={l.isFavorite ? "size-4 fill-amber-400 text-amber-500" : "size-4"} /></button>
              </div>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 truncate text-xs text-primary underline"><ExternalLink className="size-3 shrink-0" />{l.url}</a>
              {l.category && <Badge variant="secondary" className="text-[10px]"><FolderKanban className="mr-1 size-3" />{l.category}</Badge>}
              {l.description && <p className="line-clamp-2 text-xs text-muted-foreground">{l.description}</p>}
              {l.tags.length > 0 && <div className="flex flex-wrap gap-1">{l.tags.slice(0, 4).map((t) => <span key={t.taggingId} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">#{t.name}</span>)}</div>}
              <div className="flex items-center gap-1 pt-1">
                <button onClick={() => startTransition(async () => { await toggleLinkArchivedAction(l.id); router.refresh(); })} className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"><Archive className="size-3" />{l.isArchived ? "Desarquivar" : "Arquivar"}</button>
                <button onClick={() => { if (confirm("Excluir link?")) startTransition(async () => { await deleteLinkAction(l.id); router.refresh(); }); }} className="text-[11px] text-muted-foreground hover:text-destructive inline-flex items-center gap-1"><X className="size-3" />Excluir</button>
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
