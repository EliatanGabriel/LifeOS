import { Inbox } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default function InboxPage() {
  return (
    <ModulePlaceholder
      title="Inbox"
      description="Capture ideias, tarefas e lembretes rapidamente para organizar depois."
      icon={Inbox}
    />
  );
}
