"use client";
import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lightbulb, Brain, FileText, CheckSquare, Archive, Trash2, Link as LinkIcon, Bookmark, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { archiveCaptureAction, deleteCaptureAction, organizeCaptureAsNoteAction, organizeCaptureAsKnowledgeAction, organizeCaptureAsDocumentAction, organizeCaptureAsTaskAction } from "../actions";
import type { knowledgeCaptures } from "@/db/schema";

type Item = typeof knowledgeCaptures.$inferSelect;

const TYPE_META: Record<string, { label: string; icon: React.ElementType }> = {
  idea: { label: "Ideia", icon: Lightbulb },
  thought: { label: "Pensamento", icon: Brain },
  link: { label: "Link", icon: LinkIcon },
  info: { label: "Informação", icon: Bookmark },
  learning: { label: "Aprendizado", icon: Library },
  reference: { label: "Referência", icon: FileText },
  note: { label: "Anotação", icon: FileText },
};

export function KnowledgeInboxList({ items, status, counts }: { items: Item[]; status: string; counts: { inbox: number; organized: number; archived: number } }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const act = (fn: () => Promise<unknown>) => startTransition(async () => { await fn(); router.refresh(); });

  const tabs = [
    { key: "inbox", label: `Pendentes (${counts.inbox})` },
    { key: "organized", label: `Organizados (${counts.organized})` },
    { key: "archived", label: `Arquivados (${counts.archived})` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 border-b">
        {tabs.map((t) => <Link key={t.key} href={`/knowledge-inbox?status=${t.key}`} className={cn("border-b-2 px-3 py-2 text-sm", status === t.key ? "border-primary font-medium" : "border-transparent text-muted-foreground")}>{t.label}</Link>)}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <Brain className="mx-auto mb-3 size-8 text-muted-foreground/60" />
          <p className="text-sm font-medium">Nada por aqui</p>
          <p className="mt-1 text-sm text-muted-foreground">Capture ideias e organize em nota, página de conhecimento, documento ou tarefa.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const meta = TYPE_META[item.type] ?? TYPE_META.note;
            const Icon = meta.icon;
            return (
              <li key={item.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 rounded-md bg-muted p-2 text-muted-foreground"><Icon className="size-4" /></div>
                  <div className="min-w-0">
                    <p className="text-sm whitespace-pre-wrap">{item.content}</p>
                    {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-xs text-primary underline">{item.url}</a>}
                    <Badge variant="secondary" className="mt-2 text-[10px]">{meta.label}</Badge>
                  </div>
                </div>
                {item.status === "inbox" && (
                  <div className="flex flex-wrap gap-1 sm:justify-end">
                    <Button variant="ghost" size="sm" disabled={pending} onClick={() => act(() => organizeCaptureAsNoteAction(item.id))} className="h-8 text-xs text-muted-foreground"><FileText className="mr-1 size-3.5" />Nota</Button>
                    <Button variant="ghost" size="sm" disabled={pending} onClick={() => act(() => organizeCaptureAsKnowledgeAction(item.id))} className="h-8 text-xs text-muted-foreground"><Brain className="mr-1 size-3.5" />Base</Button>
                    <Button variant="ghost" size="sm" disabled={pending} onClick={() => act(() => organizeCaptureAsDocumentAction(item.id))} className="h-8 text-xs text-muted-foreground"><Library className="mr-1 size-3.5" />Documento</Button>
                    <Button variant="ghost" size="sm" disabled={pending} onClick={() => act(() => organizeCaptureAsTaskAction(item.id))} className="h-8 text-xs text-muted-foreground"><CheckSquare className="mr-1 size-3.5" />Tarefa</Button>
                    <Button variant="ghost" size="icon" disabled={pending} onClick={() => act(() => archiveCaptureAction(item.id))} className="size-8 text-muted-foreground" aria-label="Arquivar"><Archive className="size-4" /></Button>
                  </div>
                )}
                <Button variant="ghost" size="icon" disabled={pending} onClick={() => { if (confirm("Excluir?")) act(() => deleteCaptureAction(item.id)); }} className="size-8 text-muted-foreground hover:text-destructive" aria-label="Excluir"><Trash2 className="size-4" /></Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
