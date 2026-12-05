"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Brain, NotebookPen, Lightbulb, FileText, Link2, BookHeart, Plus, Settings2, InboxIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createNoteAction } from "@/features/notes/actions";
import { useRouter } from "next/navigation";
import { formatDateBR } from "@/lib/utils";

export type KnowledgeDashboardData = {
  recentNotes: { id: string; title: string; updatedAt: string }[];
  recentCaptures: { id: string; content: string; type: string; createdAt: string }[];
  favoriteDocuments: { id: string; title: string }[];
  savedLinksRecent: { id: string; url: string; title: string | null }[];
  recentJournal: { id: string; date: string; title: string | null }[];
  pendingCaptures: number;
};

const WIDGETS = [
  { id: "notes", label: "Notas recentes" },
  { id: "captures", label: "Ideias capturadas" },
  { id: "documents", label: "Documentos favoritos" },
  { id: "links", label: "Links salvos" },
  { id: "journal", label: "Diário" },
  { id: "shortcuts", label: "Atalhos" },
  { id: "pending", label: "Pendentes de organização" },
];
const KEY = "lifeos-dashboard-knowledge-hidden";

export function KnowledgeWidgets({ data }: { data: KnowledgeDashboardData }) {
  const router = useRouter();
  const [hidden, setHidden] = useState<string[]>([]);
  const [customizing, setCustomizing] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { const h = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(h)) setHidden(h); } catch { /* ignore */ } }, []);
  const toggle = (id: string) => setHidden((h) => { const next = h.includes(id) ? h.filter((x) => x !== id) : [...h, id]; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ } return next; });
  const show = (id: string) => !hidden.includes(id);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base inline-flex items-center gap-2"><Brain className="size-4" />Conhecimento</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => setCustomizing((v) => !v)}><Settings2 className="size-4" />Personalizar</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {customizing && (
          <div className="flex flex-wrap gap-2 rounded-lg border p-3">
            {WIDGETS.map((w) => <button key={w.id} onClick={() => toggle(w.id)} className={`rounded-full border px-2.5 py-1 text-xs ${show(w.id) ? "border-primary bg-primary/10" : "text-muted-foreground line-through"}`}>{w.label}</button>)}
          </div>
        )}

        {show("shortcuts") && (
          <div className="grid gap-2 sm:grid-cols-3">
            <button onClick={async () => { const r = await createNoteAction(); if (r.ok && r.id) router.push(`/notes/${r.id}`); }} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><Plus className="size-4" />Nova nota</button>
            <Link href="/knowledge" className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><Brain className="size-4" />Nova página</Link>
            <Link href="/knowledge-inbox" className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><Lightbulb className="size-4" />Capturar ideia</Link>
            <Link href="/documents" className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><FileText className="size-4" />Novo documento</Link>
            <Link href="/links" className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><Link2 className="size-4" />Salvar link</Link>
            <Link href="/journal" className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"><BookHeart className="size-4" />Diário</Link>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {show("notes") && <Widget title="Notas recentes" href="/notes" icon={NotebookPen} items={data.recentNotes.map((n) => ({ key: n.id, href: `/notes/${n.id}`, title: n.title || "Nota sem título", meta: formatDateBR(n.updatedAt.slice(0, 10)) }))} empty="Nenhuma nota." />}
          {show("captures") && <Widget title="Ideias capturadas" href="/knowledge-inbox" icon={Lightbulb} items={data.recentCaptures.map((c) => ({ key: c.id, href: "/knowledge-inbox", title: c.content.slice(0, 60), meta: c.type }))} empty="Nada capturado." />}
          {show("documents") && <Widget title="Documentos favoritos" href="/documents" icon={FileText} items={data.favoriteDocuments.map((d) => ({ key: d.id, href: `/documents/${d.id}`, title: d.title }))} empty="Nenhum favorito." />}
          {show("links") && <Widget title="Links salvos" href="/links" icon={Link2} items={data.savedLinksRecent.map((l) => ({ key: l.id, href: `/links/${l.id}`, title: l.title || l.url }))} empty="Nenhum link." />}
          {show("journal") && <Widget title="Últimas entradas do diário" href="/journal" icon={BookHeart} items={data.recentJournal.map((j) => ({ key: j.id, href: `/journal/${j.id}`, title: j.title || `Diário ${j.date}`, meta: formatDateBR(j.date) }))} empty="Sem entradas." />}
          {show("pending") && (
            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-medium inline-flex items-center gap-2"><InboxIcon className="size-4" />Itens pendentes de organização</p>
              <p className="text-2xl font-semibold">{data.pendingCaptures}</p>
              <Link href="/knowledge/review" className={buttonVariants({ variant: "ghost", size: "sm" })}>Organizar <Brain className="size-3.5" /></Link>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Widget({ title, href, icon: Icon, items, empty }: { title: string; href: string; icon: React.ElementType; items: { key: string; href: string; title: string; meta?: string }[]; empty: string }) {
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between"><p className="text-sm font-medium inline-flex items-center gap-2"><Icon className="size-4" />{title}</p><Link href={href} className="text-xs text-primary">Ver</Link></div>
      {items.length === 0 ? <p className="text-xs text-muted-foreground">{empty}</p> : <ul className="space-y-1">{items.slice(0, 5).map((i) => <li key={i.key}><Link href={i.href} className="block truncate text-xs hover:underline">{i.title}{i.meta ? <span className="ml-1 text-muted-foreground">· {i.meta}</span> : ""}</Link></li>)}</ul>}
    </div>
  );
}
