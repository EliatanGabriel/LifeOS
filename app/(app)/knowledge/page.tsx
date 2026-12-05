import Link from "next/link";
import { Brain, BookOpen, Plus, Star, FolderKanban } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatDateBR } from "@/lib/utils";
import { getKnowledgePages, getKnowledgeCategories, getCaptureCounts } from "@/features/knowledge/queries";
import { KnowledgeCaptureForm } from "@/features/knowledge/components/knowledge-capture-form";
import { CreateKnowledgeForm } from "@/features/knowledge/components/create-knowledge-form";

export default async function KnowledgePage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; tag?: string }> }) {
  const sp = await searchParams;
  const [pages, categories, captureCounts] = await Promise.all([
    getKnowledgePages({ query: sp.q, category: sp.category, tag: sp.tag }),
    getKnowledgeCategories(),
    getCaptureCounts(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Base de Conhecimento"
        description="Sua memória digital pessoal. Organize o que você aprende, documenta e quer consultar depois."
        action={
          <div className="flex gap-2">
            <Link href="/knowledge-inbox" className={buttonVariants({ variant: "outline" })}><BookOpen className="size-4" />Inbox{captureCounts.inbox ? ` (${captureCounts.inbox})` : ""}</Link>
            <Link href="/knowledge/review" className={buttonVariants({ variant: "outline" })}>Revisão</Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Brain className="size-4" />Captura rápida</CardTitle></CardHeader><CardContent><KnowledgeCaptureForm /></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Plus className="size-4" />Nova página</CardTitle></CardHeader><CardContent><CreateKnowledgeForm categories={categories} /></CardContent></Card>
      </div>

      <form className="flex flex-wrap items-center gap-2">
        <Input name="q" defaultValue={sp.q} placeholder="Pesquisar na base de conhecimento..." className="max-w-sm" />
        <select name="category" defaultValue={sp.category ?? ""} className="h-9 rounded-md border bg-background px-2 text-sm">
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Button type="submit" variant="outline" size="sm">Filtrar</Button>
        {(sp.q || sp.category) && <Link href="/knowledge" className={buttonVariants({ variant: "ghost", size: "sm" })}>Limpar</Link>}
      </form>

      {pages.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <Brain className="mx-auto mb-3 size-8 text-muted-foreground/60" />
          <p className="text-sm font-medium">Nenhuma página ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">Crie páginas por assunto (Programação, Estudos, Finanças...) e conecte informações.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {pages.map((p) => (
            <Link key={p.id} href={`/knowledge/${p.id}`}>
              <Card className="h-full transition hover:border-primary/50 hover:bg-accent/30">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold">{p.title}</h3>
                    {p.isFavorite && <Star className="size-4 shrink-0 fill-amber-400 text-amber-500" />}
                  </div>
                  {p.category && <Badge variant="secondary" className="text-[10px]"><FolderKanban className="mr-1 size-3" />{p.category}</Badge>}
                  <p className="line-clamp-2 text-xs text-muted-foreground">{p.description || "Sem descrição"}</p>
                  {p.tags.length > 0 && <div className="flex flex-wrap gap-1">{p.tags.slice(0, 4).map((t) => <span key={t.taggingId} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">#{t.name}</span>)}</div>}
                  <p className="text-[11px] text-muted-foreground">Atualizado {formatDateBR(p.updatedAt.slice(0, 10))}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
