import { NotebookPen } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default function NotesPage() {
  return (
    <ModulePlaceholder
      title="Notas"
      description="Registre ideias e informações importantes com organização flexível."
      icon={NotebookPen}
    />
  );
}
