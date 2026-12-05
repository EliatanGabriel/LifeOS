"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Archive, Trash2, FolderKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { updateLinkAction, toggleLinkFavoriteAction, toggleLinkArchivedAction, deleteLinkAction } from "../actions";
import type { LinkView } from "../queries";

const CATEGORY_SUGGESTIONS = ["Estudos", "Programação", "Trabalho", "Ferramentas", "Finanças", "Entretenimento", "Referências"];

export function LinkDetailEditor({ link }: { link: LinkView }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [form, setForm] = useState({ url: link.url, title: link.title ?? "", description: link.description ?? "", category: link.category ?? "", notes: link.notes ?? "" });
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const save = (data: Parameters<typeof updateLinkAction>[1]) => startTransition(async () => { await updateLinkAction(link.id, data); router.refresh(); });

  return (
    <Card><CardHeader><CardTitle className="text-base">Detalhes</CardTitle></CardHeader><CardContent className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => startTransition(async () => { await toggleLinkFavoriteAction(link.id); router.refresh(); })} className={link.isFavorite ? "text-amber-500" : ""}><Star className={link.isFavorite ? "fill-amber-400" : ""} />{link.isFavorite ? "Favorito" : "Favoritar"}</Button>
        <Button variant="ghost" size="sm" onClick={() => startTransition(async () => { await toggleLinkArchivedAction(link.id); router.refresh(); })}><Archive />{link.isArchived ? "Desarquivar" : "Arquivar"}</Button>
        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => { if (confirm("Excluir link?")) startTransition(async () => { await deleteLinkAction(link.id); router.push("/links"); }); }}><Trash2 />Excluir</Button>
      </div>
      <div><label className="text-xs text-muted-foreground">URL</label><Input value={form.url} onChange={(e) => set("url", e.target.value)} onBlur={() => save({ url: form.url })} /></div>
      <div><label className="text-xs text-muted-foreground">Título</label><Input value={form.title} onChange={(e) => set("title", e.target.value)} onBlur={() => save({ title: form.title })} /></div>
      <div><label className="text-xs text-muted-foreground">Descrição</label><textarea value={form.description} rows={2} className="w-full rounded-md border bg-background px-3 py-2 text-sm" onChange={(e) => set("description", e.target.value)} onBlur={() => save({ description: form.description })} /></div>
      <div className="flex items-center gap-1.5"><FolderKanban className="size-4 text-muted-foreground" /><Input value={form.category} placeholder="Categoria" list="l-cats" onChange={(e) => set("category", e.target.value)} onBlur={() => save({ category: form.category })} /><datalist id="l-cats">{CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}</datalist></div>
      <div><label className="text-xs text-muted-foreground">Observações</label><textarea value={form.notes} rows={3} className="w-full rounded-md border bg-background px-3 py-2 text-sm" onChange={(e) => set("notes", e.target.value)} onBlur={() => save({ notes: form.notes })} /></div>
    </CardContent></Card>
  );
}
