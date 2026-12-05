import { PageHeader } from "@/components/shared/page-header";
import { getDocuments, getDocumentCategories, getDocumentFolders } from "@/features/documents/queries";
import { DocumentsClient } from "@/features/documents/components/documents-client";

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; tag?: string; favorite?: string; folder?: string }> }) {
  const sp = await searchParams;
  const folderId = sp.folder === "none" ? null : sp.folder;
  const [documents, categories, folders] = await Promise.all([
    getDocuments({ query: sp.q, category: sp.category, tag: sp.tag, favorite: sp.favorite === "1", folderId }),
    getDocumentCategories(),
    getDocumentFolders(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Documentos pessoais" description="Informações acadêmicas, profissionais, certificados, cursos, referências e arquivos com armazenamento persistente." />
      <DocumentsClient documents={documents} categories={categories} folders={folders} active={{ q: sp.q ?? null, category: sp.category ?? null, tag: sp.tag ?? null, favorite: sp.favorite ?? null, folder: sp.folder ?? null }} />
    </div>
  );
}
