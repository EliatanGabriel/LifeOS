"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { createReminderAction, deleteReminderAction, setReminderStatusAction } from "../actions";
import type { ReminderRow } from "../queries";

export function RemindersManager({ reminders }: { reminders: ReminderRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = React.useState("");
  const [remindAt, setRemindAt] = React.useState("");
  const [note, setNote] = React.useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !remindAt) return;
    const res = await createReminderAction({ title, remindAt, note });
    if (res.ok) { setTitle(""); setRemindAt(""); setNote(""); toast({ type: "success", title: "Lembrete criado" }); router.refresh(); }
    else toast({ type: "error", title: "Erro", description: res.error });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_200px_auto]">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título do lembrete" className="rounded-lg border bg-background px-3 py-2 text-sm" required />
        <input type="datetime-local" value={remindAt} onChange={(e) => setRemindAt(e.target.value)} className="rounded-lg border bg-background px-3 py-2 text-sm" required />
        <Button type="submit"><Plus className="size-4" />Adicionar</Button>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota (opcional)" className="rounded-lg border bg-background px-3 py-2 text-sm sm:col-span-3" />
      </form>

      {reminders.length === 0 ? <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Nenhum lembrete.</p> : (
        <ul className="space-y-2">
          {reminders.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <div className="min-w-0"><p className="font-medium truncate">{r.title}</p><p className="text-xs text-muted-foreground"><Clock className="mr-1 inline size-3" />{r.remindAt.slice(0, 16).replace("T", " ")} · {r.status}</p>{r.note ? <p className="mt-1 text-xs text-muted-foreground">{r.note}</p> : null}</div>
              <div className="flex shrink-0 gap-1">
                {r.status === "pending" ? <button title="Concluir" onClick={async () => { await setReminderStatusAction(r.id, "done"); router.refresh(); }} className="rounded p-1.5 hover:bg-accent"><Check className="size-4" /></button> : null}
                <button title="Excluir" onClick={async () => { await deleteReminderAction(r.id); router.refresh(); }} className="rounded p-1.5 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
