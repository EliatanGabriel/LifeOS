import Link from "next/link";
import { Archive } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getKnowledgeReview } from "@/features/knowledge/queries";

function Item({ href, title, meta }: { href: string; title: string; meta?: string }) {
  return <Link href={href} className="block rounded-lg border px-3 py-2 text-sm hover:bg-accent/50"><span className="font-medium">{title}</span>{meta && <span className="ml-2 text-[11px] text-muted-foreground">{meta}</span>}</Link>;
}

export default async function KnowledgeReviewPage() {
  const r = await getKnowledgeReview();

  return (
    <div className="space-y-6">
      <PageHeader title="Revisão e organização" description="Veja o que precisa de atenção, organize e arquive." action={<Link href="/knowledge" className={buttonVariants({ variant: "outline" })}>Voltar à base</Link>} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">Notas recentes</CardTitle></CardHeader><CardContent className="space-y-1.5">{r.recentNotes.length === 0 ? <Empty /> : r.recentNotes.map((n) => <Item key={n.id} href={`/notes/${n.id}`} title={n.title || "Nota sem título"} meta={n.updatedAt.slice(0, 10)} />)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Notas sem categoria</CardTitle></CardHeader><CardContent className="space-y-1.5">{r.uncategorizedNotes.length === 0 ? <Empty /> : r.uncategorizedNotes.map((n) => <Item key={n.id} href={`/notes/${n.id}`} title={n.title || "Nota sem título"} />)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Itens pendentes da Inbox</CardTitle></CardHeader><CardContent className="space-y-1.5">{r.pendingCaptures.length === 0 ? <Empty /> : r.pendingCaptures.map((c) => <Item key={c.id} href="/knowledge-inbox" title={c.content.slice(0, 80)} meta={c.type} />)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Documentos recentemente editados</CardTitle></CardHeader><CardContent className="space-y-1.5">{r.recentDocuments.length === 0 ? <Empty /> : r.recentDocuments.map((d) => <Item key={d.id} href={`/documents/${d.id}`} title={d.title} meta={d.updatedAt.slice(0, 10)} />)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Links salvos recentemente</CardTitle></CardHeader><CardContent className="space-y-1.5">{r.recentLinks.length === 0 ? <Empty /> : r.recentLinks.map((l) => <Item key={l.id} href={`/links/${l.id}`} title={l.title || l.url} meta={l.category ?? undefined} />)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Conteúdos sem revisão há muito tempo</CardTitle></CardHeader><CardContent className="space-y-1.5">{r.staleNotes.length === 0 ? <Empty /> : r.staleNotes.map((n) => <Item key={n.id} href={`/notes/${n.id}`} title={n.title || "Nota sem título"} meta={n.updatedAt.slice(0, 10)} />)}</CardContent></Card>
      </div>

      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Archive className="size-4" />Conteúdos favoritos</CardTitle></CardHeader><CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          <FavList title="Notas" items={r.favorites.notes.map((n) => ({ key: n.id, href: `/notes/${n.id}`, title: n.title || "Nota sem título" }))} />
          <FavList title="Base de conhecimento" items={r.favorites.knowledge.map((k) => ({ key: k.id, href: `/knowledge/${k.id}`, title: k.title }))} />
          <FavList title="Documentos" items={r.favorites.documents.map((d) => ({ key: d.id, href: `/documents/${d.id}`, title: d.title }))} />
          <FavList title="Links" items={r.favorites.links.map((l) => ({ key: l.id, href: `/links/${l.id}`, title: l.title || l.url }))} />
          <FavList title="Diário" items={r.favorites.journal.map((j) => ({ key: j.id, href: `/journal/${j.id}`, title: j.title || `Diário ${j.date}` }))} />
        </div>
      </CardContent></Card>
    </div>
  );
}

function Empty() { return <p className="text-sm text-muted-foreground">Nada por aqui.</p>; }
function FavList({ title, items }: { title: string; items: { key: string; href: string; title: string }[] }) {
  return <div className="space-y-1.5"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>{items.length === 0 ? <p className="text-sm text-muted-foreground">—</p> : items.map((i) => <Item key={i.key} href={i.href} title={i.title} />)}</div>;
}
