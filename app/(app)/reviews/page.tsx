import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { todayISO, formatDateBR } from "@/lib/utils";
import { startOfWeekISO, addDaysISO } from "@/lib/time";
import { getWeeklyReview, getSavedWeeklyReview, getWeeklyReviewHistory } from "@/features/reviews/queries";
import { WeeklyReviewForm } from "@/features/reviews/components/weekly-review-form";
import { WeeklyReviewDashboard } from "@/features/reviews/components/weekly-review-dashboard";

function isValidDate(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00"); if (Number.isNaN(d.getTime())) return false;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` === s;
}

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ week?: string | string[] }> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.week) ? sp.week[0] : sp.week;
  const today = todayISO();
  const currentWeek = startOfWeekISO(today, 1);
  const weekStart = isValidDate(raw) ? startOfWeekISO(raw, 1) : currentWeek;

  const [data, saved, history] = await Promise.all([getWeeklyReview(weekStart), getSavedWeeklyReview(weekStart), getWeeklyReviewHistory(12)]);

  const weekEnd = addDaysISO(weekStart, 6);
  const prevWeek = addDaysISO(weekStart, -7);
  const nextWeek = addDaysISO(weekStart, 7);

  return (
    <div className="space-y-6">
      <PageHeader title="Revisão semanal" description={`Relatório da semana. Analise o que foi feito e planeje a próxima. Dados reais.`} action={<BookOpen className="size-5 text-muted-foreground" />} />

      {/* navegação de semana + histórico */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Link href={`/reviews?week=${prevWeek}`} aria-label="Semana anterior" className="flex size-9 items-center justify-center rounded-lg border hover:bg-muted"><ChevronLeft className="size-4" /></Link>
          <div className="min-w-0 px-1"><p className="text-sm font-semibold">{formatDateBR(weekStart)} – {formatDateBR(weekEnd)}</p><p className="text-xs text-muted-foreground">Semana iniciando segunda · {weekStart}</p></div>
          <Link href={`/reviews?week=${nextWeek}`} aria-label="Próxima semana" className="flex size-9 items-center justify-center rounded-lg border hover:bg-muted"><ChevronRight className="size-4" /></Link>
        </div>
        {weekStart !== currentWeek ? <Link href="/reviews" className="rounded-lg border px-3 py-2 text-xs hover:bg-muted">Semana atual</Link> : null}
      </div>

      <WeeklyReviewDashboard data={data} />

      {/* formulário de revisão (persistência; não altera registros originais) */}
      <WeeklyReviewForm key={weekStart} weekStart={weekStart} existing={saved ? { wins: saved.wins, pending: saved.pending, lessons: saved.lessons, nextWeek: saved.nextWeek, rating: saved.rating } : null} />

      {/* HISTÓRICO */}
      <Card>
        <CardHeader><CardTitle className="text-base">Histórico de revisões</CardTitle><CardDescription>Revisões salvas + dados por semana, organizadas por semana.</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          {history.length === 0 ? <p className="text-sm text-muted-foreground">Sem histórico ainda.</p> : history.map((h) => (
            <Link key={h.weekStart} href={`/reviews?week=${h.weekStart}`} className={`flex flex-col gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between ${h.weekStart === weekStart ? "border-primary bg-primary/5" : ""}`}>
              <span className="font-medium">{formatDateBR(h.weekStart)} – {formatDateBR(h.weekEnd)}{h.saved ? " · salva" : ""}</span>
              <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                <span>✓ {h.summary.tasksCompleted}</span><span>pendente {h.summary.tasksPending}</span><span>atrasada {h.summary.tasksOverdue}</span><span>hábitos {h.habitsConsistency}%</span><span>{h.saved?.rating ? `nota ${h.saved.rating}` : ""}</span>
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
