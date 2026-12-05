import { PageHeader } from "@/components/shared/page-header";
import { getLinks, getLinkCategories } from "@/features/links/queries";
import { LinksClient } from "@/features/links/components/links-client";

export default async function LinksPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; tag?: string; favorite?: string; archived?: string }> }) {
  const sp = await searchParams;
  const [links, categories] = await Promise.all([
    getLinks({ query: sp.q, category: sp.category, tag: sp.tag, favorite: sp.favorite === "1", archived: sp.archived === "1" }),
    getLinkCategories(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Links salvos" description="Gerencie URLs, referências e materiais úteis com categorias, tags e favoritos." />
      <LinksClient links={links} categories={categories} active={{ q: sp.q ?? null, category: sp.category ?? null, tag: sp.tag ?? null, favorite: sp.favorite ?? null, archived: sp.archived ?? null }} />
    </div>
  );
}
