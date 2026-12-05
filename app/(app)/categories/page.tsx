import { PageHeader } from "@/components/shared/page-header";
import { CategoriesManager } from "@/features/categories/components/categories-manager";
import { getCategories } from "@/features/categories/queries";

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <div className="space-y-6">
      <PageHeader title="Categorias" description="Categorias personalizadas para tarefas, projetos e eventos." />
      <CategoriesManager categories={categories} />
    </div>
  );
}
