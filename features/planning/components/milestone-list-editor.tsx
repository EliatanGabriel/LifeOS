"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Circle, Flag, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { makeMilestoneItem } from "../lists";
import type { MilestoneItem } from "../types";

type Props = { items: MilestoneItem[]; onChange: (items: MilestoneItem[]) => void };

export function MilestoneListEditor({ items, onChange }: Props) {
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDate, setDraftDate] = useState("");

  function add() {
    const title = draftTitle.trim();
    if (!title) return;
    onChange([...items, makeMilestoneItem(title, { date: draftDate || null })]);
    setDraftTitle("");
    setDraftDate("");
  }
  function update(id: string, patch: Partial<MilestoneItem>) { onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i))); }
  function remove(id: string) { onChange(items.filter((i) => i.id !== id)); }
  function move(id: string, dir: -1 | 1) {
    const idx = items.findIndex((i) => i.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  }

  const sorted = items;

  return (
    <div className="space-y-3">
      {sorted.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">Nenhum marco ainda. Registre conquistas, etapas e datas relevantes.</p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((item, idx) => (
            <li key={item.id} className="rounded-lg border border-border/70 bg-background/60 p-2.5">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => update(item.id, { done: !item.done })} className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors", item.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-border hover:border-foreground/40")} aria-pressed={item.done} aria-label={item.done ? "Marcar como não concluído" : "Marcar como concluído"}>
                  {item.done ? <Check className="size-3" /> : <Circle className="size-3 opacity-0" />}
                </button>
                <Flag className="size-3.5 shrink-0 text-muted-foreground" />
                <Input value={item.title} onChange={(e) => update(item.id, { title: e.target.value })} className={cn("h-8 flex-1 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-1", item.done && "text-muted-foreground line-through")} placeholder="Marco" />
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(item.id, -1)} disabled={idx === 0} aria-label="Mover para cima" className="text-muted-foreground"><ArrowUp className="size-3.5" /></Button>
                  <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(item.id, 1)} disabled={idx === sorted.length - 1} aria-label="Mover para baixo" className="text-muted-foreground"><ArrowDown className="size-3.5" /></Button>
                  <Button type="button" variant="ghost" size="icon-xs" onClick={() => remove(item.id)} aria-label="Remover" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></Button>
                </div>
              </div>
              <div className="mt-2 pl-7">
                <Input type="date" value={item.date ?? ""} onChange={(e) => update(item.id, { date: e.target.value || null })} className="h-8 w-full max-w-[200px] text-xs" aria-label="Data relevante" />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="Adicionar marco…" className="h-9 flex-1" />
        <Input type="date" value={draftDate} onChange={(e) => setDraftDate(e.target.value)} className="h-9 w-full sm:w-[180px]" aria-label="Data do marco" />
        <Button type="button" variant="secondary" size="sm" onClick={add} disabled={!draftTitle.trim()}><Plus className="size-4" /> Adicionar</Button>
      </div>
    </div>
  );
}
