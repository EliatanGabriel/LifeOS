import { PageHeader } from "@/components/shared/page-header";
import { InboxClient } from "@/features/inbox/components/inbox-client";
import { getInboxItems } from "@/features/inbox/queries";

export default async function InboxPage() {
  const items = await getInboxItems();
  return (
    <div className="space-y-6">
      <PageHeader title="Inbox" description="Capture rápido. Organize depois." />
      <InboxClient items={items} />
    </div>
  );
}
