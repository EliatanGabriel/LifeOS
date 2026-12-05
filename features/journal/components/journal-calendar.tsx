"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { JournalView } from "../queries";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MOOD_EMOJI: Record<string, string> = { "muito-bem": "😄", bem: "🙂", neutro: "😐", mal: "🙁", "muito-mal": "😞" };

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
}
function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function JournalCalendar({ month, calendar }: { month: string; calendar: Record<string, JournalView[]> }) {
  const router = useRouter();
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const cells: (number | null)[] = [...Array(startWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" className="size-8" onClick={() => router.push(`/journal?month=${shiftMonth(month, -1)}`)} aria-label="Mês anterior"><ChevronLeft className="size-4" /></Button>
        <span className="text-sm font-medium capitalize">{monthLabel(month)}</span>
        <Button variant="ghost" size="icon" className="size-8" onClick={() => router.push(`/journal?month=${shiftMonth(month, 1)}`)} aria-label="Próximo mês"><ChevronRight className="size-4" /></Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted-foreground">
        {WEEKDAYS.map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={i} />;
          const dateKey = `${month}-${String(day).padStart(2, "0")}`;
          const entries = calendar[dateKey] ?? [];
          return (
            <div key={i} className="min-h-[44px] rounded-md border p-1 text-[10px]">
              <div className="font-medium text-muted-foreground">{day}</div>
              <div className="space-y-0.5">
                {entries.slice(0, 2).map((e) => (
                  <Link key={e.id} href={`/journal/${e.id}`} className="block truncate rounded bg-accent px-1 py-0.5 hover:bg-accent/70" title={e.title ?? ""}>
                    {e.mood ? MOOD_EMOJI[e.mood] + " " : ""}{e.title || "•"}
                  </Link>
                ))}
                {entries.length > 2 && <span className="text-[9px] text-muted-foreground">+{entries.length - 2}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
