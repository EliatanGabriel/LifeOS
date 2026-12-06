import { PageHeader } from "@/components/shared/page-header";
import { todayISO } from "@/lib/utils";
import { addDaysISO } from "@/lib/time";
import { getMyDay } from "@/features/my-day/queries";
import { MyDayView } from "@/features/my-day/components/my-day";

function isValidDate(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00");
  if (Number.isNaN(d.getTime())) return false;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` === s;
}

export default async function MyDayPage({ searchParams }: { searchParams: Promise<{ date?: string | string[] }> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.date) ? sp.date[0] : sp.date;
  const today = todayISO();
  const date = isValidDate(raw) ? raw : today;

  const day = await getMyDay(date);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meu Dia"
        description="Central de planejamento diário: tarefas, agenda, hábitos e progresso do dia, com dados reais."
      />
      <MyDayView
        key={date}
        day={day}
        date={date}
        today={today}
        prevDate={addDaysISO(date, -1)}
        nextDate={addDaysISO(date, 1)}
      />
    </div>
  );
}
