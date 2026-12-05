"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { BookHeart } from "lucide-react";
import { ChevronLeft, ChevronRight, Plus, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn, todayISO } from "@/lib/utils";
import { createEventAction, updateEventAction, deleteEventAction } from "../actions";

type EventRow = { event: { id:string; title:string; description:string|null; date:string; startTime:string|null; endTime:string|null; categoryId:string|null }; categoryName:string|null; categoryColor:string|null };
type TaskRow = { id:string; title:string; dueDate:string|null; dueTime:string|null; status:"todo"|"doing"|"done"; priority:"low"|"medium"|"high"|"urgent"; projectName:string|null };
type Category = { id:string; name:string };

function monthMatrix(year:number, month:number) {
  const first = new Date(year, month, 1);
  const startDay = (first.getDay() + 6) % 7; // Monday start
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();
  const cells: { date:string; inMonth:boolean }[] = [];
  for (let i=startDay-1;i>=0;i--) cells.push({ date: isoDate(year, month-1, prevDays-i), inMonth:false });
  for (let d=1; d<=daysInMonth; d++) cells.push({ date: isoDate(year, month, d), inMonth:true });
  while (cells.length % 7 !== 0) cells.push({ date: isoDate(year, month+1, cells.length - (startDay + daysInMonth) + 1), inMonth:false });
  while (cells.length < 42) { const last = cells[cells.length-1].date; const n = addDaysStr(last,1); cells.push({ date:n, inMonth:false }); }
  return cells;
}
function isoDate(y:number,m:number,d:number){ const dt=new Date(y,m,d); const off=dt.getTimezoneOffset(); return new Date(dt.getTime()-off*60000).toISOString().slice(0,10); }
function addDaysStr(dateStr:string, days:number){ const d=new Date(dateStr+"T00:00:00"); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); }
function startOfWeek(dateStr:string){ const d=new Date(dateStr+"T00:00:00"); const day=(d.getDay()+6)%7; d.setDate(d.getDate()-day); return d.toISOString().slice(0,10); }
function fmtMonth(year:number, month:number){ return new Intl.DateTimeFormat("pt-BR",{month:"long", year:"numeric"}).format(new Date(year,month,1)); }
function fmtDay(dateStr:string){ return new Intl.DateTimeFormat("pt-BR",{weekday:"long", day:"2-digit", month:"long"}).format(new Date(dateStr+"T00:00:00")); }
function fmtShort(dateStr:string){ return new Intl.DateTimeFormat("pt-BR",{day:"2-digit", month:"2-digit"}).format(new Date(dateStr+"T00:00:00")); }

export function CalendarClient({ events, tasks, categories, initialDate, journal = [] }: { events: EventRow[]; tasks: TaskRow[]; categories: Category[]; initialDate?: string; journal?: { id: string; date: string; title: string | null }[] }) {
  const today = todayISO();
  const initial = initialDate ?? today;
  const [cursor, setCursor] = useState(initial);
  const [mode, setMode] = useState<"month"|"week"|"day">("month");
  const [selected, setSelected] = useState(initial);
  const [openNew, setOpenNew] = useState(false);
  const [editEvent, setEditEvent] = useState<EventRow | null>(null);
  const [pending, startTransition] = useTransition();

  const curDate = new Date(cursor+"T00:00:00");
  const year = curDate.getFullYear();
  const month = curDate.getMonth();

  const tasksByDate = useMemo(() => {
    const m = new Map<string, TaskRow[]>();
    for (const t of tasks) { if(!t.dueDate) continue; const a=m.get(t.dueDate)??[]; a.push(t); m.set(t.dueDate,a); }
    return m;
  }, [tasks]);
  const eventsByDate = useMemo(() => {
    const m = new Map<string, EventRow[]>();
    for (const e of events) { const a=m.get(e.event.date)??[]; a.push(e); m.set(e.event.date,a); }
    return m;
  }, [events]);

  function nav(delta:number){
    const d = new Date(cursor+"T00:00:00");
    if (mode === "month") d.setMonth(d.getMonth()+delta);
    else if (mode === "week") d.setDate(d.getDate() + delta*7);
    else d.setDate(d.getDate()+delta);
    const iso = d.toISOString().slice(0,10);
    setCursor(iso); setSelected(iso);
  }

  const weekStart = startOfWeek(cursor);
  const weekDays = Array.from({length:7}, (_,i)=>addDaysStr(weekStart,i));
  const monthCells = monthMatrix(year, month);
  const selectedTasks = tasksByDate.get(selected) ?? [];
  const selectedEvents = eventsByDate.get(selected) ?? [];
  const journalByDate = useMemo(() => { const m = new Map<string, { id:string; date:string; title:string|null }[]>(); for (const j of journal) { const a = m.get(j.date) ?? []; a.push(j); m.set(j.date, a); } return m; }, [journal]);
  const selectedJournal = journalByDate.get(selected) ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={()=>nav(-1)} aria-label="Anterior"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon" onClick={()=>nav(1)} aria-label="Próximo"><ChevronRight className="size-4" /></Button>
          <Button variant="ghost" onClick={()=>{ setCursor(today); setSelected(today); }}>Hoje</Button>
          <h2 className="ml-2 text-lg font-semibold capitalize">{mode==="month" ? fmtMonth(year,month) : mode==="week" ? `Semana de ${fmtShort(weekStart)}` : fmtDay(cursor)}</h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border p-0.5">
            {(["month","week","day"] as const).map(m => (
              <Button key={m} variant={mode===m?"secondary":"ghost"} size="sm" className="h-8" onClick={()=>setMode(m)}>{m==="month"?"Mês":m==="week"?"Semana":"Dia"}</Button>
            ))}
          </div>
          <Button onClick={()=>{ setOpenNew(true); }}><Plus className="size-4" />Novo evento</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0">
          <CardContent className="p-3 sm:p-4">
            {mode === "month" && (
              <div>
                <div className="grid grid-cols-7 border-b pb-2 text-center text-xs font-medium text-muted-foreground">
                  {["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(d=><div key={d} className="py-1">{d}</div>)}
                </div>
                <div className="grid grid-cols-7">
                  {monthCells.map((cell) => {
                    const dayTasks = tasksByDate.get(cell.date) ?? [];
                    const dayEvents = eventsByDate.get(cell.date) ?? [];
                    const isToday = cell.date === today;
                    const isSel = cell.date === selected;
                    return (
                      <button key={cell.date} onClick={()=>setSelected(cell.date)} className={cn("min-h-[92px] border-b border-r p-1.5 text-left align-top transition-colors hover:bg-muted/40 sm:min-h-[110px] sm:p-2", !cell.inMonth && "bg-muted/20 text-muted-foreground/60", isSel && "bg-accent/40")}>
                        <div className="flex items-center justify-between">
                          <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs", isToday && "bg-primary text-primary-foreground font-semibold")}>{Number(cell.date.slice(8,10))}</span>
                          {(dayTasks.length+dayEvents.length)>0 && <span className="text-[10px] text-muted-foreground">{dayTasks.length+dayEvents.length}</span>}
                        </div>
                        <div className="mt-1 space-y-1">
                          {dayEvents.slice(0,2).map(ev => <div key={ev.event.id} className="truncate rounded bg-sky-100 px-1 py-0.5 text-[10px] text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">● {ev.event.title}</div>)}
                          {dayTasks.slice(0,2).map(t => <div key={t.id} className={cn("truncate rounded px-1 py-0.5 text-[10px]", t.status==="done"?"bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300":"bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300")}>✓ {t.title}</div>)}
                          {(dayEvents.length+dayTasks.length)>4 && <div className="text-[10px] text-muted-foreground">+{dayEvents.length+dayTasks.length-4} mais</div>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {mode === "week" && (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
                {weekDays.map((date) => {
                  const dayTasks = tasksByDate.get(date) ?? [];
                  const dayEvents = eventsByDate.get(date) ?? [];
                  const isToday = date === today;
                  const isSel = date === selected;
                  return (
                    <button key={date} onClick={()=>setSelected(date)} className={cn("min-h-[140px] rounded-lg border p-2 text-left hover:bg-muted/30", isSel && "ring-2 ring-primary/40", isToday && "border-primary/40")}>
                      <div className="mb-2 flex items-center justify-between"><span className="text-xs text-muted-foreground">{new Intl.DateTimeFormat("pt-BR",{weekday:"short"}).format(new Date(date+"T00:00:00"))}</span><span className={cn("text-sm font-medium", isToday && "text-primary")}>{date.slice(8,10)}</span></div>
                      <div className="space-y-1">
                        {dayEvents.map(ev => <div key={ev.event.id} className="truncate rounded bg-sky-100 px-1.5 py-1 text-[10px] text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">{ev.event.startTime ? `${ev.event.startTime} ` : ""}{ev.event.title}</div>)}
                        {dayTasks.map(t => <div key={t.id} className={cn("truncate rounded px-1.5 py-1 text-[10px]", t.status==="done"?"bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300":"bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300")}>{t.dueTime ? `${t.dueTime} ` : ""}{t.title}</div>)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {mode === "day" && (
              <div className="space-y-3">
                <p className="text-sm font-medium capitalize">{fmtDay(selected)}</p>
                <div className="space-y-2">
                  {selectedEvents.length === 0 && selectedTasks.length === 0 && <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Nada agendado para este dia.</div>}
                  {selectedEvents.map(ev => (
                    <div key={ev.event.id} className="flex items-start justify-between gap-3 rounded-lg border bg-sky-50/50 p-3 dark:bg-sky-950/10">
                      <div><p className="text-sm font-medium">{ev.event.title}</p><p className="text-xs text-muted-foreground">{ev.event.startTime ? `${ev.event.startTime}${ev.event.endTime ? ` - ${ev.event.endTime}` : ""}` : "Dia inteiro"}{ev.categoryName ? ` • ${ev.categoryName}` : ""}</p>{ev.event.description && <p className="mt-1 text-xs text-muted-foreground">{ev.event.description}</p>}</div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="size-8" onClick={()=>setEditEvent(ev)}><Pencil className="size-4" /></Button>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" disabled={pending} onClick={()=>{ if(confirm("Excluir este evento?")) startTransition(async()=>{ await deleteEventAction(ev.event.id); }); }}><Trash2 className="size-4" /></Button>
                      </div>
                    </div>
                  ))}
                  {selectedJournal.map(j => (
                    <Link key={j.id} href={`/journal/${j.id}`} className="flex items-center gap-2 rounded-lg border bg-emerald-50/50 p-3 dark:bg-emerald-950/10"><BookHeart className="size-4 text-emerald-600" /><span className="text-sm">{j.title || "Diário"}</span><Badge variant="outline" className="ml-auto text-[10px]">Diário</Badge></Link>
                  ))}
                  {selectedTasks.map(t => (
                    <div key={t.id} className="flex items-center justify-between gap-3 rounded-lg border bg-amber-50/50 p-3 dark:bg-amber-950/10">
                      <div><p className={cn("text-sm font-medium", t.status==="done" && "line-through text-muted-foreground")}>{t.title}</p><p className="text-xs text-muted-foreground">{t.dueTime ? t.dueTime : "Sem horário"} • {t.status==="done"?"Concluída":t.status==="doing"?"Em andamento":"Pendente"}</p></div>
                      <Badge variant="outline" className="text-[10px]">Tarefa</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base capitalize">{fmtDay(selected)}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <EventDialog categories={categories} defaultDate={selected} open={openNew} onOpenChange={setOpenNew} />
              </div>
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Eventos</p>
                {selectedEvents.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum evento.</p> : (
                  <div className="space-y-2">{selectedEvents.map(ev => (
                    <div key={ev.event.id} className="flex items-start justify-between gap-2 rounded-lg border p-2.5">
                      <div className="min-w-0"><p className="truncate text-sm font-medium">{ev.event.title}</p><p className="text-[11px] text-muted-foreground">{ev.event.startTime ? `${ev.event.startTime}${ev.event.endTime?`-${ev.event.endTime}`:""}` : "Dia inteiro"}</p></div>
                      <div className="flex shrink-0 gap-1">
                        <button className="text-muted-foreground hover:text-foreground" onClick={()=>setEditEvent(ev)} aria-label="Editar"><Pencil className="size-3.5" /></button>
                        <button className="text-muted-foreground hover:text-destructive" onClick={()=>{ if(confirm("Excluir evento?")) startTransition(async()=>{await deleteEventAction(ev.event.id);}); }} aria-label="Excluir"><Trash2 className="size-3.5" /></button>
                      </div>
                    </div>
                  ))}</div>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Tarefas do dia</p>
                {selectedTasks.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma tarefa com prazo.</p> : (
                  <div className="space-y-2">{selectedTasks.map(t => (
                    <div key={t.id} className="rounded-lg border p-2.5">
                      <p className={cn("text-sm font-medium", t.status==="done" && "line-through text-muted-foreground")}>{t.title}</p>
                      <p className="text-[11px] text-muted-foreground">{t.dueTime ?? "Sem horário"} • {t.status==="done"?"Concluída":t.status==="doing"?"Em andamento":"Pendente"}</p>
                    </div>
                  ))}</div>
                )}
              </div>
            </CardContent>
          </Card>
          <Card className="border-dashed"><CardContent className="p-4 text-xs text-muted-foreground"><span className="inline-flex items-center gap-2 mr-3"><span className="size-2 rounded-full bg-sky-500" />Evento</span><span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-amber-500" />Tarefa</span></CardContent></Card>
        </div>
      </div>

      {editEvent && <EventDialog categories={categories} event={editEvent} open={!!editEvent} onOpenChange={(v)=>{ if(!v) setEditEvent(null); }} />}
    </div>
  );
}

function EventDialog({ categories, defaultDate, event, open, onOpenChange }: { categories: Category[]; defaultDate?: string; event?: EventRow; open: boolean; onOpenChange: (v:boolean)=>void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string|null>(null);
  const [categoryId, setCategoryId] = useState(event?.event.categoryId ?? "none");
  function submit(fd: FormData) {
    setError(null);
    if (event) fd.set("id", event.event.id);
    fd.set("categoryId", categoryId === "none" ? "" : categoryId);
    startTransition(async () => {
      const r = event ? await updateEventAction(fd) : await createEventAction(fd);
      if (!r.ok) { setError(r.error); return; }
      onOpenChange(false);
    });
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>

      <DialogContent>
        <DialogHeader><DialogTitle>{event ? "Editar evento" : "Novo evento"}</DialogTitle></DialogHeader>
        <form action={submit} className="space-y-4">
          <div className="space-y-2"><Label>Título *</Label><Input name="title" defaultValue={event?.event.title ?? ""} required maxLength={160} /></div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={event?.event.description ?? ""} rows={3} /></div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2 sm:col-span-1"><Label>Data *</Label><Input name="date" type="date" defaultValue={event?.event.date ?? defaultDate ?? todayISO()} required /></div>
            <div className="space-y-2"><Label>Início</Label><Input name="startTime" type="time" defaultValue={event?.event.startTime ?? ""} /></div>
            <div className="space-y-2"><Label>Fim</Label><Input name="endTime" type="time" defaultValue={event?.event.endTime ?? ""} /></div>
          </div>
          <div className="space-y-2"><Label>Categoria</Label><Select value={categoryId} onValueChange={(v)=>v&&setCategoryId(v)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">Sem categoria</SelectItem>{categories.map(c=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={()=>onOpenChange(false)}>Cancelar</Button><Button type="submit" disabled={pending}>{pending?"Salvando...":"Salvar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
