"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateJournalEntryAction, toggleJournalFavoriteAction, deleteJournalEntryAction } from "../actions";
import { MOODS } from "../constants";
import type { JournalView } from "../queries";

const MOOD_LABELS: Record<string, string> = { "muito-bem": "😄 Muito bem", bem: "🙂 Bem", neutro: "😐 Neutro", mal: "🙁 Mal", "muito-mal": "😞 Muito mal" };

export function JournalEditor({ entry }: { entry: JournalView }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [form, setForm] = useState({ date: entry.date, title: entry.title ?? "", content: entry.content ?? "", mood: entry.mood ?? "" });
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const save = (data: Parameters<typeof updateJournalEntryAction>[1]) => startTransition(async () => { await updateJournalEntryAction(entry.id, data); router.refresh(); });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input type="date" value={form.date} onChange={(e) => { set("date", e.target.value); save({ date: e.target.value }); }} className="h-9 rounded-md border bg-background px-2 text-sm" />
        <Select value={form.mood || "__none"} onValueChange={(v) => { const val = v === "__none" ? "" : (v ?? ""); set("mood", val); save({ mood: val || null }); }}>
          <SelectTrigger className="w-[170px]"><SelectValue placeholder="Humor" /></SelectTrigger>
          <SelectContent><SelectItem value="__none">Sem humor</SelectItem>{MOODS.map((m) => <SelectItem key={m} value={m}>{MOOD_LABELS[m]}</SelectItem>)}</SelectContent>
        </Select>
        <Button variant="ghost" size="sm" onClick={() => startTransition(async () => { await toggleJournalFavoriteAction(entry.id); router.refresh(); })} className={entry.isFavorite ? "text-amber-500" : ""}><Star className={entry.isFavorite ? "fill-amber-400" : ""} />{entry.isFavorite ? "Favorita" : "Favoritar"}</Button>
        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => { if (confirm("Excluir entrada?")) startTransition(async () => { await deleteJournalEntryAction(entry.id); router.push("/journal"); }); }}><Trash2 />Excluir</Button>
      </div>
      <Input value={form.title} placeholder="Título (opcional)" onChange={(e) => { set("title", e.target.value); save({ title: e.target.value }); }} />
      <textarea value={form.content} placeholder="Escreva livremente..." rows={12} className="w-full rounded-md border bg-background px-3 py-2 text-sm" onChange={(e) => { set("content", e.target.value); save({ content: e.target.value }); }} />
    </div>
  );
}
