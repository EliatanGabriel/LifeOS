"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { saveWeeklyReviewAction } from "../actions";

export function WeeklyReviewForm({ weekStart, existing }: { weekStart: string; existing: { wins: string | null; pending: string | null; lessons: string | null; nextWeek: string | null; rating: number | null } | null }) {
  const router = useRouter(); const { toast } = useToast();
  const [wins, setWins] = React.useState(existing?.wins ?? "");
  const [pending, setPending] = React.useState(existing?.pending ?? "");
  const [lessons, setLessons] = React.useState(existing?.lessons ?? "");
  const [nextWeek, setNextWeek] = React.useState(existing?.nextWeek ?? "");
  const [rating, setRating] = React.useState<number | null>(existing?.rating ?? null);
  const [busy, setBusy] = React.useState(false);

  async function save() {
    setBusy(true);
    const res = await saveWeeklyReviewAction({ weekStart, wins, pending, lessons, nextWeek, rating });
    setBusy(false);
    if (res.ok) { toast({ type: "success", title: "Revisão salva" }); router.refresh(); } else toast({ type: "error", title: res.error });
  }

  return (
    <Card><CardHeader><CardTitle className="text-base">Sua revisão</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Field label="Vitórias da semana" value={wins} onChange={setWins} />
        <Field label="O que ficou pendente" value={pending} onChange={setPending} />
        <Field label="Lições aprendidas" value={lessons} onChange={setLessons} />
        <Field label="Foco da próxima semana" value={nextWeek} onChange={setNextWeek} />
        <div className="flex items-center gap-2"><span className="text-sm text-muted-foreground">Avaliação:</span>{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRating(rating === n ? null : n)} className={`size-8 rounded-lg border text-sm ${rating === n ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent"}`}>{n}</button>)}</div>
        <div className="flex justify-end"><Button onClick={save} disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}Salvar revisão</Button></div>
      </CardContent></Card>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label className="block text-sm">{label}<textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm" /></label>;
}
