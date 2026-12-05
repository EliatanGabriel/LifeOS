"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Star, BookHeart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateBR } from "@/lib/utils";
import { toggleJournalFavoriteAction } from "../actions";
import type { JournalView } from "../queries";

const MOOD_EMOJI: Record<string, string> = { "muito-bem": "😄", bem: "🙂", neutro: "😐", mal: "🙁", "muito-mal": "😞" };

function strip(s: string | null) { return (s ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); }

export function JournalList({ entries, query }: { entries: JournalView[]; query: string | null }) {
  const router = useRouter();
  const [q, setQ] = useState(query ?? "");
  const [pending, startTransition] = useTransition();
  const [favOnly, setFavOnly] = useState(false);
  const visible = favOnly ? entries.filter((e) => e.isFavorite) : entries;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar no diário..." className="pl-8" onKeyDown={(e) => { if (e.key === "Enter") router.push(`/journal?q=${encodeURIComponent(q)}`); }} /></div>
        <Button variant={favOnly ? "default" : "outline"} size="sm" onClick={() => setFavOnly((v) => !v)}><Star className="size-4" />Favoritas</Button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center"><BookHeart className="mx-auto mb-3 size-8 text-muted-foreground/60" /><p className="text-sm font-medium">Nenhuma entrada</p><p className="mt-1 text-sm text-muted-foreground">Comece a escrever no seu diário.</p></div>
      ) : (
        <ul className="space-y-2">
          {visible.map((e) => (
            <li key={e.id}>
              <Card><CardContent className="flex items-start justify-between gap-3 p-4">
                <Link href={`/journal/${e.id}`} className="min-w-0">
                  <div className="flex items-center gap-2">
                    {e.mood && <span>{MOOD_EMOJI[e.mood]}</span>}
                    <span className="font-medium">{e.title || `Diário ${formatDateBR(e.date)}`}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{strip(e.content) || "Sem conteúdo"}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{formatDateBR(e.date)}{e.tags.length ? ` · ${e.tags.map((t) => "#" + t.name).join(" ")}` : ""}</p>
                </Link>
                <button aria-label="Favoritar" onClick={() => startTransition(async () => { await toggleJournalFavoriteAction(e.id); router.refresh(); })} className="text-muted-foreground hover:text-amber-500"><Star className={e.isFavorite ? "size-4 fill-amber-400 text-amber-500" : "size-4"} /></button>
              </CardContent></Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
