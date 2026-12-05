"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, CheckSquare, FolderKanban, Target, Repeat, NotebookPen, FileText, Link2, BookHeart, Brain, Wallet, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { SearchResult, SearchType } from "../types";

const TYPE_META: Record<SearchType, { label: string; icon: React.ElementType }> = {
  task: { label: "Tarefa", icon: CheckSquare },
  project: { label: "Projeto", icon: FolderKanban },
  goal: { label: "Meta", icon: Target },
  habit: { label: "Hábito", icon: Repeat },
  note: { label: "Nota", icon: NotebookPen },
  document: { label: "Documento", icon: FileText },
  link: { label: "Link", icon: Link2 },
  journal: { label: "Diário", icon: BookHeart },
  knowledge: { label: "Base de Conhecimento", icon: Brain },
  transaction: { label: "Finanças", icon: Wallet },
};

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "Tudo" },
  { value: "note", label: "Notas" },
  { value: "knowledge", label: "Base" },
  { value: "document", label: "Documentos" },
  { value: "link", label: "Links" },
  { value: "journal", label: "Diário" },
  { value: "task", label: "Tarefas" },
  { value: "project", label: "Projetos" },
  { value: "goal", label: "Metas" },
  { value: "habit", label: "Hábitos" },
  { value: "transaction", label: "Finanças" },
];

export function SearchClient({ initialQuery, initialType }: { initialQuery: string; initialType: string }) {
  const [q, setQ] = useState(initialQuery);
  const [type, setType] = useState(initialType);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim()) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=${type}&limit=40`, { signal: ctrl.signal });
        const data = await res.json();
        setResults(data.results ?? []);
      } catch { /* aborted */ } finally { setLoading(false); }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, type]);
  const shown = q.trim() ? results : [];

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar em todo o LifeOS..." className="h-12 pl-10 text-base" autoFocus />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => <button key={f.value} onClick={() => setType(f.value)} className={`rounded-full border px-3 py-1 text-xs ${type === f.value ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}>{f.label}</button>)}
      </div>

      {loading && <p className="inline-flex items-center gap-1 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Buscando...</p>}
      {!loading && q.trim() && shown.length === 0 && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhum resultado para “{q}”.</p>}

      <ul className="space-y-2">
        {shown.map((r) => {
          const meta = TYPE_META[r.type];
          const Icon = meta.icon;
          return (
            <li key={`${r.type}:${r.id}`}>
              <Link href={r.href} className="flex items-start gap-3 rounded-xl border bg-card p-3 hover:bg-accent/40">
                <div className="mt-0.5 rounded-md bg-muted p-2 text-muted-foreground"><Icon className="size-4" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  {r.subtitle && <p className="line-clamp-1 text-xs text-muted-foreground">{r.subtitle}</p>}
                </div>
                <Badge variant="secondary" className="shrink-0 text-[10px]">{meta.label}</Badge>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
