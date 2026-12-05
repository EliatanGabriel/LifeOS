import { CalendarDays } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default function CalendarPage() {
  return (
    <ModulePlaceholder
      title="Calendário"
      description="Visualize tarefas, eventos e compromissos em uma linha do tempo centralizada."
      icon={CalendarDays}
    />
  );
}
