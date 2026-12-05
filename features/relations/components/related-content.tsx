"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Link2, Plus, X, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { addRelationAction, removeRelationAction } from "../actions";
import type { RelatedItem } from "../queries";
import { typeLabel, type SearchResult, type SearchType } from "@/features/search/types";

const TYPE_ICON_LABEL: Record<string, string> = { note: "Nota", knowledge: "Base", document: "Documento", link: "Link", journal: "Diário", task: "Tarefa", project: "Projeto", goal: "Meta", area: "Área", transaction: "Finanças" };

export function RelatedContent({ entityType, entityId, related }: { entityType: string; entityId: string; related: RelatedItem[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const [candidates, setCandidates] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const search = async (query: string) => {
    setQ(query);
    if (!query.trim()) { setCandidates([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=15`);
      const data = await res.json();
      const relatedIds = new Set(related.map((r) => `${r.type}:${r.id}`));
      setCandidates((data.results as SearchResult[]).filter((c) => !(c.type === entityType && c.id === entityId) && !relatedIds.has(`${c.type}:${c.id}`)));
    } finally { setLoading(false); }
  };

  const add = async (c: SearchResult) => {
    await addRelationAction(entityType, entityId, c.type, c.id);
    setQ(""); setCandidates([]); setAdding(false); router.refresh();
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base inline-flex items-center gap-2"><Link2 className="size-4" />Conteúdos relacionados</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => setAdding((v) => !v)}><Plus className="mr-1 size-3.5" />Relacionar</Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {adding && (
          <div className="space-y-2 rounded-lg border p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => void search(e.target.value)} placeholder="Buscar tarefa, projeto, meta, nota, documento, link, diário, área..." className="pl-8" />
            </div>
            {loading && <p className="text-xs text-muted-foreground">Buscando...</p>}
            {candidates.length > 0 && (
              <ul className="max-h-56 space-y-1 overflow-y-auto">
                {candidates.map((c) => (
                  <li key={`${c.type}:${c.id}`}>
                    <button type="button" onClick={() => void add(c)} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent">
                      <span className="truncate">{c.title}</span>
                      <Badge variant="secondary" className="shrink-0 text-[10px]">{TYPE_ICON_LABEL[c.type] ?? typeLabel(c.type as SearchType)}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!loading && q.trim() && candidates.length === 0 && <p className="text-xs text-muted-foreground">Nenhum resultado.</p>}
          </div>
        )}

        {related.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum conteúdo relacionado. Use “Relacionar” para conectar tarefas, projetos, metas, notas, documentos, links, diário, áreas da vida e finanças.</p>
        ) : (
          <ul className="space-y-1.5">
            {related.map((r) => (
              <li key={r.relationId} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
                <Link href={r.href} className="min-w-0">
                  <span className="block truncate text-sm font-medium hover:underline">{r.title}</span>
                  <span className="block text-[11px] text-muted-foreground">{TYPE_ICON_LABEL[r.type] ?? r.type}{r.subtitle ? ` · ${r.subtitle}` : ""}</span>
                </Link>
                <button type="button" aria-label="Remover relação" onClick={async () => { await removeRelationAction(r.relationId); router.refresh(); }} className="shrink-0 text-muted-foreground hover:text-destructive">
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
