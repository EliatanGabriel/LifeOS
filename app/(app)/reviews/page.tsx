import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { todayISO } from "@/lib/utils";
import { startOfWeekISO, addDaysISO } from "@/lib/time";
import { getProductivityStats } from "@/features/reports/queries";
import { db } from "@/db";
import { weeklyReviews } from "@/db/schema";
import { eq } from "drizzle-orm";
import { WeeklyReviewForm } from "@/features/reviews/components/weekly-review-form";

export default async function ReviewsPage() {
  const today = todayISO();
  const weekStart = startOfWeekISO(today, 1);
  const period = { start: weekStart, end: addDaysISO(weekStart, 6), label: "Esta semana", preset: "custom" as const };
  const stats = await getProductivityStats(period);
  const existing = db.select().from(weeklyReviews).where(eq(weeklyReviews.weekStart, weekStart)).get();

  return (
    <div className="space-y-6">
      <PageHeader title="Revisão semanal" description={`Semana de ${period.start} a ${period.end}. Reflita, registre vitórias e planeje a próxima.`} action={<BookOpen className="size-5 text-muted-foreground" />} />

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Tarefas concluídas</p><p className="mt-1 text-2xl font-semibold">{stats.completed}</p></div>
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Tarefas criadas</p><p className="mt-1 text-2xl font-semibold">{stats.created}</p></div>
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Taxa de conclusão</p><p className="mt-1 text-2xl font-semibold">{stats.completionRate}%</p></div>
        <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Projetos concluídos</p><p className="mt-1 text-2xl font-semibold">{stats.projectsCompleted}</p></div>
      </div>

      <WeeklyReviewForm weekStart={weekStart} existing={existing ? { wins: existing.wins, pending: existing.pending, lessons: existing.lessons, nextWeek: existing.nextWeek, rating: existing.rating } : null} />
    </div>
  );
}
