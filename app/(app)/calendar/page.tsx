import { PageHeader } from "@/components/shared/page-header";
import { CalendarClient } from "@/features/calendar/components/calendar-client";
import { getEvents } from "@/features/calendar/queries";
import { getTasksWithMeta, getCategories } from "@/features/tasks/queries";
import { getJournalEntries } from "@/features/journal/queries";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const sp = await searchParams;
  const [events, tasks, categories, journal] = await Promise.all([getEvents(), getTasksWithMeta(), getCategories(), getJournalEntries()]);
  const taskRows = tasks.map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate, dueTime: t.dueTime, status: t.status, priority: t.priority, projectName: t.projectName }));
  return (
    <div className="space-y-6">
      <PageHeader title="Calendário" description="Veja tarefas, prazos e eventos em um só lugar." />
      <CalendarClient events={events} tasks={taskRows} categories={categories} initialDate={sp.date} journal={journal.map((j) => ({ id: j.id, date: j.date, title: j.title }))} />
    </div>
  );
}
