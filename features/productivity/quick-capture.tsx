"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, CheckSquare, NotebookPen, CalendarDays, TrendingDown, TrendingUp, Lightbulb, Bell, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { todayISO } from "@/lib/utils";
import { createTaskAction } from "@/features/tasks/actions";
import { createNoteAction } from "@/features/notes/actions";
import { createEventAction } from "@/features/calendar/actions";
import { createTransactionAction } from "@/features/finance/actions";
import { createInboxItemAction } from "@/features/inbox/actions";
import { createReminderAction } from "@/features/reminders/actions";

type CaptureType = "task" | "note" | "event" | "expense" | "income" | "idea" | "reminder";

const TYPES: Array<{ id: CaptureType; label: string; icon: React.ComponentType<{ className?: string }>; placeholder: string }> = [
  { id: "task", label: "Tarefa", icon: CheckSquare, placeholder: "O que precisa ser feito?" },
  { id: "note", label: "Nota", icon: NotebookPen, placeholder: "Anotação rápida..." },
  { id: "event", label: "Evento", icon: CalendarDays, placeholder: "Nome do evento..." },
  { id: "expense", label: "Despesa", icon: TrendingDown, placeholder: "Descrição da despesa..." },
  { id: "income", label: "Receita", icon: TrendingUp, placeholder: "Descrição da receita..." },
  { id: "idea", label: "Ideia", icon: Lightbulb, placeholder: "Sua ideia..." },
  { id: "reminder", label: "Lembrete", icon: Bell, placeholder: "Lembrete..." },
];

export function QuickCapture() {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<CaptureType>("task");
  const [text, setText] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [date, setDate] = React.useState(todayISO());
  const [pending, setPending] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ type?: CaptureType }>).detail;
      if (detail?.type) setType(detail.type);
      setOpen(true);
    };
    window.addEventListener("lifeos:quick-capture", handler);
    return () => window.removeEventListener("lifeos:quick-capture", handler);
  }, []);

  React.useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 30); }, [open, type]);

  const current = TYPES.find((t) => t.id === type)!;
  const needsAmount = type === "expense" || type === "income";
  const needsDate = type === "event" || type === "reminder" || needsAmount;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setPending(true);
    try {
      let result: { ok: boolean; error?: string } = { ok: true };
      if (type === "task") {
        const fd = new FormData(); fd.set("title", text); fd.set("priority", "medium"); fd.set("status", "todo"); fd.set("dueDate", date || "");
        result = await createTaskAction(fd);
      } else if (type === "note") {
        result = await createNoteAction({ title: text });
      } else if (type === "event") {
        const fd = new FormData(); fd.set("title", text); fd.set("date", date || todayISO());
        result = await createEventAction(fd);
      } else if (type === "expense" || type === "income") {
        const fd = new FormData(); fd.set("type", type); fd.set("description", text); fd.set("amount", amount || "0"); fd.set("date", date || todayISO());
        result = await createTransactionAction(fd);
      } else if (type === "idea") {
        const fd = new FormData(); fd.set("content", text); fd.set("type", "idea");
        result = await createInboxItemAction(fd);
      } else if (type === "reminder") {
        result = await createReminderAction({ title: text, remindAt: date || todayISO() });
      }

      if (result.ok) { toast({ type: "success", title: "Criado!", description: `${current.label} adicionado.` }); setText(""); setAmount(""); setOpen(false); router.refresh(); }
      else toast({ type: "error", title: "Não foi possível criar", description: result.error });
    } catch { toast({ type: "error", title: "Erro inesperado" }); }
    finally { setPending(false); }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} aria-label="Captura rápida" title="Captura rápida (C)" className="fixed bottom-20 right-4 z-40 size-12 rounded-full shadow-lg md:bottom-6 md:right-6">
        <Plus className="size-5" />
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-xl border bg-popover p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-3 text-sm font-semibold">Captura rápida</h2>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {TYPES.map((t) => {
                const Icon = t.icon; const active = t.id === type;
                return <button key={t.id} type="button" onClick={() => setType(t.id)} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${active ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent"}`}><Icon className="size-3.5" />{t.label}</button>;
              })}
            </div>
            <form onSubmit={submit} className="space-y-2">
              <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder={current.placeholder} className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" required />
              {needsAmount ? <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Valor (R$)" inputMode="decimal" className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" /> : null}
              {needsDate ? (
                <input type={type === "reminder" ? "datetime-local" : "date"} value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
              ) : null}
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Adicionar</Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
