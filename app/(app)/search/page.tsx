import { PageHeader } from "@/components/shared/page-header";
import { SearchClient } from "@/features/search/components/search-client";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      <PageHeader title="Busca global" description="Encontre tarefas, projetos, metas, hábitos, notas, documentos, links, diário e movimentações financeiras." />
      <SearchClient initialQuery={sp.q ?? ""} initialType={sp.type ?? "all"} />
    </div>
  );
}
