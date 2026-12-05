"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, CornerDownLeft } from "lucide-react";
import type { SearchResult } from "../types";

const TYPE_LABEL: Record<string, string> = { task: "Tarefa", project: "Projeto", goal: "Meta", habit: "Hábito", note: "Nota", document: "Documento", link: "Link", journal: "Diário", knowledge: "Base", transaction: "Finanças" };

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // global Ctrl/Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !e.shiftKey) { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    const openHandler = () => setOpen(true);
    window.addEventListener("keydown", handler);
    window.addEventListener("lifeos:open-search", openHandler);
    return () => { window.removeEventListener("keydown", handler); window.removeEventListener("lifeos:open-search", openHandler); };
  }, []);

  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 30); }, [open]);

  useEffect(() => {
    if (!q.trim()) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try { const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=12`, { signal: ctrl.signal }); const data = await res.json(); setResults(data.results ?? []); setSel(0); } catch { /* aborted */ }
    }, 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);
  const shown = q.trim() ? results : [];

  const go = (r: SearchResult) => { setOpen(false); setQ(""); router.push(r.href); };
  const goSearchPage = () => { setOpen(false); router.push(`/search?q=${encodeURIComponent(q)}`); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, shown.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[sel]) go(shown[sel]); else goSearchPage(); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onClick={() => setOpen(false)}>
      <div className="w-full max-w-lg rounded-xl border bg-popover shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b px-3 py-2.5">
          <Search className="size-4 text-muted-foreground" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKeyDown} placeholder="Pesquisar em todo o LifeOS..." className="flex-1 bg-transparent text-sm outline-none" />
          <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground" aria-label="Fechar"><X className="size-4" /></button>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-1">
          {shown.map((r, i) => (
            <button key={`${r.type}:${r.id}`} onClick={() => go(r)} onMouseEnter={() => setSel(i)} className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm ${i === sel ? "bg-accent" : ""}`}>
              <span className="truncate">{r.title}</span>
              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{TYPE_LABEL[r.type] ?? r.type}</span>
            </button>
          ))}
          {q.trim() && shown.length === 0 && <p className="px-3 py-4 text-center text-sm text-muted-foreground">Nenhum resultado.</p>}
          {q.trim() && (
            <button onClick={goSearchPage} className="mt-1 flex w-full items-center gap-2 rounded-lg border-t px-3 py-2 text-sm text-primary hover:bg-accent"><Search className="size-3.5" />Ver todos os resultados <CornerDownLeft className="ml-auto size-3.5" /></button>
          )}
        </div>
        <div className="border-t px-3 py-1.5 text-[10px] text-muted-foreground">↑↓ navegar · Enter abrir · Esc fechar · Ctrl/⌘+K abrir</div>
      </div>
    </div>
  );
}
