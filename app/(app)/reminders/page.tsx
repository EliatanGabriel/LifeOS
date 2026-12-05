import { Bell } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { getReminders } from "@/features/reminders/queries";
import { RemindersManager } from "@/features/reminders/components/reminders-manager";

export default async function RemindersPage() {
  const reminders = await getReminders({ limit: 200 });
  return (
    <div className="space-y-6">
      <PageHeader title="Lembretes" description="Lembretes com data e horário. Disponibilizados como notificações quando vencem." action={<Bell className="size-5 text-muted-foreground" />} />
      <RemindersManager reminders={reminders} />
    </div>
  );
}
