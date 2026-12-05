import { BookOpen } from "lucide-react";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default function ReviewsPage() {
  return (
    <ModulePlaceholder
      title="Revisões"
      description="Faça revisões semanais e mensais para acompanhar sua evolução."
      icon={BookOpen}
    />
  );
}
