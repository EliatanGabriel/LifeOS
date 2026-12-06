"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Circle, Plus, Target, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { makeObjectiveItem } from "../lists";
import { OBJECTIVE_CATEGORIES, OBJECTIVE_CATEGORY_LABELS, type GoalOption, type ObjectiveCategory, type ObjectiveItem } from "../types";

type Props = {
  items: ObjectiveItem[];
  onChange: (items: ObjectiveItem[]) => void;
  goals: GoalOption[];
};

export function ObjectiveListEditor({ items, onChange, goals }: Props) {
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState<ObjectiveCategory>("other");
  const goalById = new Map(goals.map((g) => [g.id, g]));
  const activeGoals = goals.filter((g) => g.status === "active");

  function add() {
    const text = draft.trim();
    if (!text) return;
    onChange([...items, makeObjectiveItem(text, { category })]);
    setDraft("");
  }
  function update(id: string, patch: Partial<ObjectiveItem>) { onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i))); }
  function remove(id: string) { onChange(items.filter((i) => i.id !== id)); }
  function move(id: string, dir: -1 | 1) {
    const idx = items.findIndex((i) => i.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  }

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">Nenhum objetivo ainda. Defina o que quer conquistar no ano.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => {
            const goal = item.goalId ? goalById.get(item.goalId) : null;
            return (
              <li key={item.id} className="rounded-lg border border-border/70 bg-background/60 p-2.5">
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => update(item.id, { done: !item.done })} className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors", item.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-border hover:border-foreground/40")} aria-pressed={item.done} aria-label={item.done ? "Marcar como não concluído" : "Marcar como concluído"}>
                    {item.done ? <Check className="size-3" /> : <Circle className="size-3 opacity-0" />}
                  </button>
                  <Input value={item.text} onChange={(e) => update(item.id, { text: e.target.value })} className={cn("h-8 flex-1 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-1", item.done && "text-muted-foreground line-through")} placeholder="Objetivo" />
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(item.id, -1)} disabled={idx === 0} aria-label="Mover para cima" className="text-muted-foreground"><ArrowUp className="size-3.5" /></Button>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(item.id, 1)} disabled={idx === items.length - 1} aria-label="Mover para baixo" className="text-muted-foreground"><ArrowDown className="size-3.5" /></Button>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => remove(item.id)} aria-label="Remover" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></Button>
                  </div>
                </div>
                <div className="mt-2 grid gap-2 pl-7 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-muted-foreground">Área</span>
                    <select value={item.category} onChange={(e) => update(item.id, { category: e.target.value as ObjectiveCategory })} className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs">
                      {OBJECTIVE_CATEGORIES.map((c) => <option key={c} value={c}>{OBJECTIVE_CATEGORY_LABELS[c]}</option>)}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground"><Target className="size-3" /> Meta vinculada</span>
                    <select value={item.goalId ?? ""} onChange={(e) => update(item.id, { goalId: e.target.value || null })} className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs">
                      <option value="">— Nenhuma —</option>
                      {activeGoals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                      {item.goalId && !activeGoals.some((g) => g.id === item.goalId) && goal ? <option value={item.goalId}>{goal.title}</option> : null}
                    </select>
                  </label>
                </div>
                {goal ? (
                  <div className="mt-2 pl-7">
                    <Link href="/goals" className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground">
                      <Target className="size-3" /> {goal.title} <Badge variant="outline" className="h-4 px-1 text-[10px]">{goal.progressPercent}%</Badge>
                    </Link>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="Adicionar objetivo…" className="h-9 flex-1" />
        <select value={category} onChange={(e) => setCategory(e.target.value as ObjectiveCategory)} className="h-9 rounded-md border border-border bg-background px-2 text-sm" aria-label="Área do objetivo">
          {OBJECTIVE_CATEGORIES.map((c) => <option key={c} value={c}>{OBJECTIVE_CATEGORY_LABELS[c]}</option>)}
        </select>
        <Button type="button" variant="secondary" size="sm" onClick={add} disabled={!draft.trim()}><Plus className="size-4" /> Adicionar</Button>
      </div>
    </div>
  );
}
