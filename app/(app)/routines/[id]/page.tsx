import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus, Trash2, ArrowUp, ArrowDown, CheckCircle2, Circle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getRoutineById, getRoutineItems, getRoutineLogsToday, getHabitsLite } from "@/features/routines/queries";
import { addRoutineItemAction, deleteRoutineItemAction, moveRoutineItemAction, toggleRoutineItemDoneAction } from "@/features/routines/actions";
import { cn } from "@/lib/utils";

export default async function RoutineDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const routine = await getRoutineById(id);
  if (!routine) notFound();
  const [items, logs, habits] = await Promise.all([getRoutineItems(id), getRoutineLogsToday(id), getHabitsLite()]);
  const doneSet = new Set(logs.map((l)=>l.itemId));
  const progress = items.length ? Math.round((doneSet.size / items.length) * 100) : 0;

  async function addItem(fd: FormData) { "use server"; fd.set("routineId", id); await addRoutineItemAction(fd); }
  async function delItem(fd: FormData) { "use server"; await deleteRoutineItemAction(String(fd.get("id"))); }
  async function move(fd: FormData) { "use server"; await moveRoutineItemAction(String(fd.get("id")), String(fd.get("dir")) as "up"|"down"); }
  async function toggle(fd: FormData) { "use server"; await toggleRoutineItemDoneAction(id, String(fd.get("itemId"))); }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/routines" className={cn(buttonVariants({variant:"ghost",size:"sm"}), "mb-2 -ml-2 text-muted-foreground")}><ArrowLeft className="size-4" />Voltar</Link>
        <PageHeader title={routine.name} description={routine.description ?? "Execução da rotina"} />
      </div>

      <Card><CardContent className="p-5"><div className="mb-2 flex items-center justify-between text-sm"><span className="text-muted-foreground">Progresso de hoje</span><span className="font-medium">{progress}% ({doneSet.size}/{items.length})</span></div><div className="h-2.5 rounded-full bg-muted"><div className="h-2.5 rounded-full bg-primary transition-all" style={{width:`${progress}%`}} /></div></CardContent></Card>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit"><CardHeader><CardTitle className="text-base">Adicionar atividade</CardTitle></CardHeader><CardContent>
          <form action={addItem} className="space-y-3">
            <div className="space-y-2"><Label>Título *</Label><Input name="title" required maxLength={160} placeholder="Ex.: Meditar" /></div>
            <div className="grid gap-3 grid-cols-2"><div className="space-y-2"><Label>Duração (min)</Label><Input name="durationMinutes" type="number" min={0} max={600} /></div><div className="space-y-2"><Label>Horário</Label><Input name="timeOfDay" type="time" /></div></div>
            <div className="space-y-2"><Label>Vincular hábito (opcional)</Label>
              <select name="habitId" className="h-9 w-full rounded-md border bg-background px-3 text-sm">
                <option value="">Sem vínculo</option>
                {habits.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
            <Button type="submit"><Plus className="size-4" />Adicionar</Button>
          </form>
        </CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">Atividades</CardTitle><CardDescription>Marque cada etapa ao concluir. Se vinculada a um hábito, o registro do hábito também é feito.</CardDescription></CardHeader><CardContent className="space-y-2">
          {items.length===0 ? <p className="text-sm text-muted-foreground">Nenhuma atividade na rotina.</p> : items.map((row, idx) => {
            const done = doneSet.has(row.item.id);
            return (
              <div key={row.item.id} className="flex items-center gap-2 rounded-lg border p-3">
                <form action={toggle}><input type="hidden" name="itemId" value={row.item.id} /><button className="text-muted-foreground hover:text-primary">{done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5" />}</button></form>
                <div className="min-w-0 flex-1"><p className={cn("text-sm font-medium", done && "line-through text-muted-foreground")}>{row.item.title}</p><p className="text-[11px] text-muted-foreground">{row.item.timeOfDay ?? "--:--"}{row.item.durationMinutes ? ` • ${row.item.durationMinutes} min` : ""}{row.habitName ? ` • hábito: ${row.habitName}` : ""}</p></div>
                <div className="flex items-center gap-1">
                  <form action={move}><input type="hidden" name="id" value={row.item.id} /><input type="hidden" name="dir" value="up" /><Button type="submit" variant="ghost" size="icon" className="size-8" disabled={idx===0}><ArrowUp className="size-4" /></Button></form>
                  <form action={move}><input type="hidden" name="id" value={row.item.id} /><input type="hidden" name="dir" value="down" /><Button type="submit" variant="ghost" size="icon" className="size-8" disabled={idx===items.length-1}><ArrowDown className="size-4" /></Button></form>
                  <form action={delItem}><input type="hidden" name="id" value={row.item.id} /><Button type="submit" variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></Button></form>
                </div>
              </div>
            );
          })}
        </CardContent></Card>
      </div>
    </div>
  );
}
