import { Target } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default function GoalsPage() {
  return (
    <ModulePlaceholder
      title="Metas"
      description="Defina objetivos, marcos e acompanhe sua evolução ao longo do tempo."
      icon={Target}
    />
  );
}
