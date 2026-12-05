import Link from "next/link";
import { BookHeart, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getJournalEntries, getJournalCalendar } from "@/features/journal/queries";
import { JournalList } from "@/features/journal/components/journal-list";
import { JournalCalendar } from "@/features/journal/components/journal-calendar";
import { JournalCreateForm } from "@/features/journal/components/journal-create-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { todayISO } from "@/lib/utils";

export default async function JournalPage({ searchParams }: { searchParams: Promise<{ q?: string; month?: string; view?: string; tag?: string }> }) {
  const sp = await searchParams;
  const today = todayISO();
  const month = sp.month ?? today.slice(0, 7);
  const [entries, calendar] = await Promise.all([getJournalEntries({ query: sp.q, tag: sp.tag }), getJournalCalendar(month)]);

  return (
    <div className="space-y-6">
      <PageHeader title="Diário pessoal" description="Um espaço privado para registrar acontecimentos, pensamentos e experiências." />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Plus className="size-4" />Nova entrada</CardTitle></CardHeader><CardContent><JournalCreateForm defaultDate={today} /></CardContent></Card>
          <JournalList entries={entries} query={sp.q ?? null} />
        </div>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><BookHeart className="size-4" />Calendário</CardTitle></CardHeader><CardContent><JournalCalendar month={month} calendar={calendar} /></CardContent></Card>
        </div>
      </div>
    </div>
  );
}
