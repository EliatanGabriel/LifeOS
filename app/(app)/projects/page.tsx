import { FolderKanban } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default function ProjectsPage() {
  return (
    <ModulePlaceholder
      title="Projetos"
      description="Acompanhe iniciativas pessoais, prazos e progresso em um só lugar."
      icon={FolderKanban}
    />
  );
}
