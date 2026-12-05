"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2, FolderKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateDocumentAction, toggleDocumentFavoriteAction, deleteDocumentAction } from "../actions";
import type { DocumentView } from "../queries";

const CATEGORY_SUGGESTIONS = ["Informações acadêmicas", "Informações profissionais", "Certificados", "Cursos", "Anotações de trabalho", "Referências importantes", "Documentações de projetos", "Pessoal", "Finanças"];

export function DocumentEditor({ doc, categories }: { doc: DocumentView; categories: string[] }) {
  const router = useRouter();
  const [title, setTitle] = useState(doc.title);
  const [description, setDescription] = useState(doc.description ?? "");
  const [category, setCategory] = useState(doc.category ?? "");
  const [, startTransition] = useTransition();

  const save = (data: { title?: string; description?: string; category?: string }) => startTransition(async () => { await updateDocumentAction(doc.id, data); router.refresh(); });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => startTransition(async () => { await toggleDocumentFavoriteAction(doc.id); router.refresh(); })} className={doc.isFavorite ? "text-amber-500" : ""}><Star className={doc.isFavorite ? "fill-amber-400" : ""} />{doc.isFavorite ? "Favorito" : "Favoritar"}</Button>
        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => { if (confirm("Excluir este documento e seus arquivos?")) startTransition(async () => { await deleteDocumentAction(doc.id); router.push("/documents"); }); }}><Trash2 />Excluir</Button>
      </div>
      <Input value={title} placeholder="Título" className="border-0 px-0 text-2xl font-semibold shadow-none focus-visible:ring-0" onChange={(e) => { setTitle(e.target.value); save({ title: e.target.value }); }} />
      <textarea value={description} placeholder="Descrição" rows={2} className="w-full rounded-md border bg-background px-3 py-2 text-sm" onChange={(e) => { setDescription(e.target.value); save({ description: e.target.value }); }} />
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <FolderKanban className="size-4" />
        <Input value={category} placeholder="Categoria" list="doc-cats" className="max-w-[240px]" onChange={(e) => { setCategory(e.target.value); save({ category: e.target.value }); }} />
        <datalist id="doc-cats">{[...new Set([...categories, ...CATEGORY_SUGGESTIONS])].map((c) => <option key={c} value={c} />)}</datalist>
      </div>
    </div>
  );
}
