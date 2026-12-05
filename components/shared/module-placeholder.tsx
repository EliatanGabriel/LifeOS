import type { LucideIcon } from "lucide-react";
import { Construction } from "lucide-react";
import { PageHeader } from "./page-header";
import { EmptyState } from "./empty-state";

type Props = {
  title: string;
  description: string;
  icon?: LucideIcon;
};

export function ModulePlaceholder({ title, description, icon = Construction }: Props) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={icon}
        title="Módulo em construção"
        description="A base deste módulo já está preparada na estrutura do projeto. A implementação funcional será feita nas próximas fases."
      />
    </div>
  );
}
