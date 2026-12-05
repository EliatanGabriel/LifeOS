import { PageHeader } from "@/components/shared/page-header";
import { ProjectsClient } from "@/features/projects/components/projects-client";
import { getProjects } from "@/features/projects/queries";
import { getCategories } from "@/features/categories/queries";

export default async function ProjectsPage() {
  const [projects, categories] = await Promise.all([getProjects(), getCategories()]);
  return (
    <div className="space-y-6">
      <PageHeader title="Projetos" description="Acompanhe iniciativas pessoais, tarefas e progresso." />
      <ProjectsClient projects={projects} categories={categories} />
    </div>
  );
}
