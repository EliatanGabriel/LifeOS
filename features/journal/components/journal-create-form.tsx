"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createJournalEntryAction } from "../actions";
import { MOODS } from "../constants";

const MOOD_LABELS: Record<string, string> = { "muito-bem": "😄 Muito bem", bem: "🙂 Bem", neutro: "😐 Neutro", mal: "🙁 Mal", "muito-mal": "😞 Muito mal" };

export function JournalCreateForm({ defaultDate }: { defaultDate: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mood, setMood] = useState("");

  return (
    <form action={(fd) => { if (mood) fd.set("mood", mood); startTransition(async () => { const r = await createJournalEntryAction(fd); if (r.ok && r.id) router.push(`/journal/${r.id}`); }); }} className="space-y-2">
      <div className="flex gap-2">
        <input type="date" name="date" defaultValue={defaultDate} className="h-9 rounded-md border bg-background px-2 text-sm" />
        <Select value={mood} onValueChange={(v) => setMood(v ?? "")}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Humor (opcional)" /></SelectTrigger>
          <SelectContent>{MOODS.map((m) => <SelectItem key={m} value={m}>{MOOD_LABELS[m]}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Input name="title" placeholder="Título (opcional)" maxLength={200} />
      <textarea name="content" placeholder="O que aconteceu hoje? O que você pensou? Escreva livremente..." rows={4} className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
      <Button type="submit" size="sm" disabled={pending}>{pending ? "Salvando..." : "Criar entrada"}</Button>
    </form>
  );
}
