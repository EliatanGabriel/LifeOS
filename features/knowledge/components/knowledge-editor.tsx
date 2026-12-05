"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RichEditor } from "@/features/notes/components/rich-editor";
import { updateKnowledgePageAction, toggleKnowledgeFavoriteAction, deleteKnowledgePageAction } from "../actions";
import type { KnowledgePage } from "../queries";

export function KnowledgeEditor({ page, categories }: { page: KnowledgePage; categories: string[] }) {
  const router = useRouter();
  const [title, setTitle] = useState(page.title);
  const [description, setDescription] = useState(page.description ?? "");
  const [category, setCategory] = useState(page.category ?? "");
  const [saved, setSaved] = useState(true);
  const [, startTransition] = useTransition();
  const contentRef = useRef(page.content ?? "");
  const titleRef = useRef(title);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { titleRef.current = title; }, [title]);

  const save = (data: { title?: string; description?: string; category?: string; content?: string }) => {
    setSaved(false);
    startTransition(async () => { await updateKnowledgePageAction(page.id, data); setSaved(true); });
  };

  const scheduleContent = (html: string) => {
    contentRef.current = html; setSaved(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => save({ content: html }), 800);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => startTransition(async () => { await toggleKnowledgeFavoriteAction(page.id); router.refresh(); })} className={page.isFavorite ? "text-amber-500" : ""}>
          <Star className={page.isFavorite ? "fill-amber-400" : ""} />{page.isFavorite ? "Favorita" : "Favoritar"}
        </Button>
        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => { if (confirm("Excluir esta página?")) startTransition(async () => { await deleteKnowledgePageAction(page.id); router.push("/knowledge"); }); }}><Trash2 />Excluir</Button>
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">{saved ? <><CheckCircle2 className="size-3.5 text-emerald-500" />Salvo</> : <><Loader2 className="size-3.5 animate-spin" />Salvando...</>}</span>
      </div>

      <Input value={title} placeholder="Título" className="border-0 px-0 text-2xl font-semibold shadow-none focus-visible:ring-0" onChange={(e) => { setTitle(e.target.value); save({ title: e.target.value }); }} />
      <div className="flex flex-wrap gap-2">
        <Input value={description} placeholder="Descrição curta" className="flex-1" onChange={(e) => { setDescription(e.target.value); save({ description: e.target.value }); }} />
        <Input value={category} placeholder="Categoria" list="k-cats" className="max-w-[200px]" onChange={(e) => { setCategory(e.target.value); save({ category: e.target.value }); }} />
        <datalist id="k-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      <RichEditor content={page.content ?? ""} onChange={scheduleContent} placeholder="Escreva a página..." />
    </div>
  );
}
