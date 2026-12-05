import { PageHeader } from "@/components/shared/page-header";
import { getDocuments, getDocumentCategories } from "@/features/documents/queries";
import { DocumentsClient } from "@/features/documents/components/documents-client";

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; tag?: string; favorite?: string }> }) {
  const sp = await searchParams;
  const [documents, categories] = await Promise.all([
    getDocuments({ query: sp.q, category: sp.category, tag: sp.tag, favorite: sp.favorite === "1" }),
    getDocumentCategories(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Documentos pessoais" description="Informações acadêmicas, profissionais, certificados, cursos, referências e arquivos com armazenamento persistente." />
      <DocumentsClient documents={documents} categories={categories} active={{ q: sp.q ?? null, category: sp.category ?? null, tag: sp.tag ?? null, favorite: sp.favorite ?? null }} />
    </div>
  );
}
