"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Trash2, Check, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { NOTIFICATION_CATEGORY_LABEL, type NotificationCategory } from "../types";
import { markNotificationReadAction, markNotificationUnreadAction, markAllNotificationsReadAction, deleteNotificationAction, deleteReadNotificationsAction, deleteAllNotificationsAction } from "../actions";
import type { NotificationRow } from "../queries";
import { Pagination, paginate } from "@/components/shared/pagination";

export function NotificationsList({ items, categories }: { items: NotificationRow[]; categories: string[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [filter, setFilter] = React.useState<string>("all");
  const [readFilter, setReadFilter] = React.useState<"all" | "unread" | "read">("all");
  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);

  const shown = items.filter((n) => {
    if (filter !== "all" && n.category !== filter) return false;
    if (readFilter === "unread" && n.readAt) return false;
    if (readFilter === "read" && !n.readAt) return false;
    if (q && !(`${n.title} ${n.body ?? ""}`.toLowerCase().includes(q.toLowerCase()))) return false;
    return true;
  });

  async function act(fn: () => Promise<unknown>) { await fn(); router.refresh(); }
  const paged = paginate(shown, page, pageSize);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar..." className="rounded-lg border bg-background px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border bg-background px-2 py-1.5 text-sm">
          <option value="all">Todas as categorias</option>
          {categories.map((c) => <option key={c} value={c}>{NOTIFICATION_CATEGORY_LABEL[c] ?? c}</option>)}
        </select>
        <select value={readFilter} onChange={(e) => setReadFilter(e.target.value as typeof readFilter)} className="rounded-lg border bg-background px-2 py-1.5 text-sm">
          <option value="all">Todas</option><option value="unread">Não lidas</option><option value="read">Lidas</option>
        </select>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => act(markAllNotificationsReadAction)}><CheckCheck className="size-4" />Marcar todas como lidas</Button>
          <Button variant="outline" size="sm" onClick={() => act(deleteReadNotificationsAction)}><Trash2 className="size-4" />Limpar lidas</Button>
          <Button variant="destructive" size="sm" onClick={() => { if (confirm("Excluir todas as notificações?")) act(deleteAllNotificationsAction); }}>Limpar tudo</Button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center"><Bell className="mx-auto size-5 text-muted-foreground" /><p className="mt-2 text-sm text-muted-foreground">Nenhuma notificação.</p></div>
      ) : (
        <ul className="space-y-2">
          {paged.map((n) => {
            const isUnread = !n.readAt;
            const body = (
              <div className={`flex items-start gap-3 rounded-lg border p-3 ${isUnread ? "border-primary/30 bg-primary/5" : ""}`}>
                <Circle className={`mt-1 size-2 shrink-0 ${isUnread ? "fill-primary text-primary" : "text-muted-foreground/40"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-medium">{n.title}</p><span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{NOTIFICATION_CATEGORY_LABEL[n.category as NotificationCategory] ?? n.category}</span></div>
                  {n.body ? <p className="mt-1 text-xs text-muted-foreground">{n.body}</p> : null}
                  <p className="mt-1 text-[10px] text-muted-foreground">{n.createdAt.slice(0, 16).replace("T", " ")}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button title={isUnread ? "Marcar como lida" : "Marcar como não lida"} onClick={(e) => { e.preventDefault(); act(() => isUnread ? markNotificationReadAction(n.id) : markNotificationUnreadAction(n.id)); }} className="rounded p-1.5 hover:bg-accent"><Check className="size-4" /></button>
                  <button title="Excluir" onClick={(e) => { e.preventDefault(); act(() => deleteNotificationAction(n.id)); }} className="rounded p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button>
                </div>
              </div>
            );
            return <li key={n.id}>{n.href ? <a href={n.href} onClick={() => { if (isUnread) act(() => markNotificationReadAction(n.id)); }}>{body}</a> : body}</li>;
          })}
        </ul>
      )}
      <Pagination page={page} pageSize={pageSize} total={shown.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
      <div className="flex justify-center"><Button variant="ghost" size="sm" onClick={() => { toast({ type: "info", title: "Atualizado" }); router.refresh(); }}>Atualizar</Button></div>
    </div>
  );
}
