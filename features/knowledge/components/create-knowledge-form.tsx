"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createKnowledgePageAction } from "../actions";

export function CreateKnowledgeForm({ categories }: { categories: string[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); startTransition(async () => { const r = await createKnowledgePageAction({ title, category }); if (!r.ok) setError(r.error); else router.push(`/knowledge/${r.id}`); }); }} className="space-y-2">
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título da página (ex: Programação)" required maxLength={200} />
      <div className="flex items-center gap-2">
        <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Categoria" maxLength={120} list="k-categories" className="flex-1" />
        <datalist id="k-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        <Button type="submit" size="sm" disabled={pending || !title.trim()}>{pending ? "Criando..." : "Criar"}</Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </form>
  );
}
