import { Bell } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { getNotifications, getNotificationCountsByCategory } from "@/features/notifications/queries";
import { NotificationsList } from "@/features/notifications/components/notifications-list";
import { getPreferences } from "@/features/settings/prefs";
import { NotificationPreferences } from "@/features/notifications/components/notification-preferences";

export default async function NotificationsPage() {
  const [items, counts] = await Promise.all([getNotifications({ limit: 200 }), getNotificationCountsByCategory()]);
  const prefs = getPreferences();
  const categories = Object.keys(counts);

  return (
    <div className="space-y-6">
      <PageHeader title="Central de notificações" description="Notificações internas do sistema. Diferente das notificações externas do navegador." action={<Bell className="size-5 text-muted-foreground" />} />
      <NotificationsList items={items} categories={categories} />
      <NotificationPreferences prefs={prefs.notifications} />
    </div>
  );
}
