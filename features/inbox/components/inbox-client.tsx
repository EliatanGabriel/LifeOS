"use client";
import { useState, useTransition } from "react";
import { Inbox, Archive, Trash2, CheckSquare, FolderKanban, NotebookPen, Lightbulb, Bell, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { createInboxItemAction, archiveInboxItemAction, deleteInboxItemAction, convertInboxToTaskAction, convertInboxToProjectAction, convertInboxToNoteAction } from "../actions";
import { formatDateBR } from "@/lib/utils";

type Item = { id: string; content: string; type: "idea"|"task"|"note"|"reminder"; status: "inbox"|"done"|"archived"; createdAt: string };
const typeMeta = {
  idea: { label:"Ideia", icon: Lightbulb },
  task: { label:"Tarefa", icon: CheckSquare },
  note: { label:"Nota", icon: StickyNote },
  reminder: { label:"Lembrete", icon: Bell },
} as const;

export function InboxClient({ items }: { items: Item[] }) {
  const [type, setType] = useState("idea");
  const [showArchived, setShowArchived] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const visible = items.filter((i) => showArchived ? i.status === "archived" : i.status === "inbox");

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-4">
          <form action={(fd) => { setError(null); fd.set("type", type); startTransition(async () => { const r = await createInboxItemAction(fd); if(!r.ok) setError(r.error); else (document.getElementById("inbox-form") as HTMLFormElement|null)?.reset(); }); }} id="inbox-form" className="flex flex-col gap-3 sm:flex-row">
            <Input name="content" placeholder="Capturar ideia, tarefa ou lembrete..." className="flex-1" required maxLength={500} />
            <div className="flex gap-2">
              <Select value={type} onValueChange={(v)=>v&&setType(v)}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="idea">Ideia</SelectItem>
                  <SelectItem value="task">Tarefa</SelectItem>
                  <SelectItem value="note">Nota</SelectItem>
                  <SelectItem value="reminder">Lembrete</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Capturar"}</Button>
            </div>
          </form>
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{visible.length} item(ns)</p>
        <Button variant="ghost" size="sm" onClick={()=>setShowArchived(v=>!v)} className="text-muted-foreground">
          {showArchived ? "Ver inbox" : "Ver arquivados"}
        </Button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <Inbox className="mx-auto mb-3 size-8 text-muted-foreground/60" />
          <p className="text-sm font-medium">{showArchived ? "Nenhum item arquivado" : "Inbox vazia"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{showArchived ? "Itens arquivados aparecem aqui." : "Capture rapidamente algo para organizar depois."}</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => {
            const Meta = typeMeta[item.type];
            const Icon = Meta.icon;
            return (
              <li key={item.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 rounded-md bg-muted p-2 text-muted-foreground"><Icon className="size-4" /></div>
                  <div className="min-w-0">
                    <p className="text-sm">{item.content}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{Meta.label}</Badge>
                      <span className="text-[11px] text-muted-foreground">{formatDateBR(item.createdAt.slice(0,10))}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 sm:justify-end">
                  {item.status === "inbox" && (
                    <>
                      <Button variant="ghost" size="sm" disabled={pending} onClick={()=>startTransition(async()=>{await convertInboxToTaskAction(item.id);})} className="h-8 text-xs text-muted-foreground"><CheckSquare className="mr-1 size-3.5" />Tarefa</Button>
                      <Button variant="ghost" size="sm" disabled={pending} onClick={()=>startTransition(async()=>{await convertInboxToProjectAction(item.id);})} className="h-8 text-xs text-muted-foreground"><FolderKanban className="mr-1 size-3.5" />Projeto</Button>
                      <Button variant="ghost" size="sm" disabled={pending} onClick={()=>startTransition(async()=>{await convertInboxToNoteAction(item.id);})} className="h-8 text-xs text-muted-foreground"><NotebookPen className="mr-1 size-3.5" />Nota</Button>
                      <Button variant="ghost" size="icon" disabled={pending} onClick={()=>startTransition(async()=>{await archiveInboxItemAction(item.id);})} className="size-8 text-muted-foreground" aria-label="Arquivar"><Archive className="size-4" /></Button>
                    </>
                  )}
                  <Button variant="ghost" size="icon" disabled={pending} onClick={()=>{ if(confirm("Excluir este item?")) startTransition(async()=>{await deleteInboxItemAction(item.id);}); }} className="size-8 text-muted-foreground hover:text-destructive" aria-label="Excluir"><Trash2 className="size-4" /></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
