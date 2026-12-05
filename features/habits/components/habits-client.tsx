"use client";
import { useState, useTransition } from "react";
import { Plus, Pencil, Trash2, CheckCircle2, Circle, Pause, Play, Flame, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { createHabitAction, updateHabitAction, deleteHabitAction, logHabitAction, toggleHabitStatusAction } from "../actions";
import { todayISO, cn } from "@/lib/utils";

type HabitRow = {
  habit: { id:string; name:string; description:string|null; frequencyType:"daily"|"specific_days"|"times_per_week"|"times_per_month"; daysOfWeek:string|null; timesPerPeriod:number; timeOfDay:string|null; startDate:string|null; categoryId:string|null; areaId:string|null; goalId:string|null; consistencyTarget:number; status:"active"|"paused"|"archived" };
  areaName:string|null; areaColor:string|null; goalTitle:string|null; categoryName:string|null;
  streaks:{current:number;best:number}; consistency7:number; consistency30:number; scheduledToday:boolean; doneToday:boolean; periodCount:number;
  logs: { date:string; done:boolean }[];
};
type Option = { id:string; name:string };

const freqLabel = { daily:"Diário", specific_days:"Dias específicos", times_per_week:"Vezes por semana", times_per_month:"Vezes por mês" } as const;
const DAYS = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

export function HabitsClient({ items, areas, goals, categories, today }: { items: HabitRow[]; areas: Option[]; goals: Option[]; categories: Option[]; today: string }) {
  const [filter, setFilter] = useState<"today"|"all">("today");
  const [pending, startTransition] = useTransition();
  const active = items.filter((i)=>i.habit.status !== "archived");
  const shown = filter === "today" ? active.filter((i)=>i.scheduledToday || i.habit.frequencyType==="times_per_week" || i.habit.frequencyType==="times_per_month") : active;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Button variant={filter==="today"?"secondary":"ghost"} size="sm" onClick={()=>setFilter("today")}>Hoje</Button>
          <Button variant={filter==="all"?"secondary":"ghost"} size="sm" onClick={()=>setFilter("all")}>Todos</Button>
        </div>
        <HabitDialog areas={areas} goals={goals} categories={categories} />
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Nenhum hábito para mostrar. Crie um hábito para acompanhar sua consistência.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((i) => {
            const h = i.habit;
            const canMark = h.status === "active";
            return (
              <Card key={h.id} className={cn(h.status==="paused" && "opacity-70")}> 
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base truncate">{h.name}</CardTitle>
                      <CardDescription className="line-clamp-2">{h.description || freqLabel[h.frequencyType]}</CardDescription>
                    </div>
                    <div className="flex items-center gap-1">
                      <HabitDialog areas={areas} goals={goals} categories={categories} habit={i} />
                      <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" disabled={pending} onClick={()=>{ if(confirm("Excluir este hábito e seu histórico?")) startTransition(async()=>{ await deleteHabitAction(h.id); }); }}><Trash2 className="size-4" /></Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="text-[10px]">{freqLabel[h.frequencyType]}</Badge>
                    {h.status==="paused" && <Badge variant="outline" className="text-[10px]">Pausado</Badge>}
                    {i.areaName && <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"><span className="size-2 rounded-full" style={{backgroundColor:i.areaColor ?? "#64748b"}} />{i.areaName}</span>}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-muted-foreground">
                      {(h.frequencyType==="times_per_week" || h.frequencyType==="times_per_month") ? (
                        <span>{i.periodCount}/{h.timesPerPeriod} neste período</span>
                      ) : (
                        <span>{i.doneToday ? "Concluído hoje" : (i.scheduledToday ? "Pendente hoje" : "Não programado hoje")}</span>
                      )}
                    </div>
                    <Button size="sm" variant={i.doneToday ? "secondary" : "default"} disabled={pending || !canMark} onClick={()=>startTransition(async()=>{ const fd=new FormData(); fd.set("habitId", h.id); fd.set("date", today); await logHabitAction(fd); })}>
                      {i.doneToday ? <CheckCircle2 className="mr-1 size-4" /> : <Circle className="mr-1 size-4" />}
                      {i.doneToday ? "Feito" : "Marcar"}
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-muted/50 p-2"><p className="text-[10px] text-muted-foreground">Sequência</p><p className="text-sm font-semibold inline-flex items-center gap-1 justify-center"><Flame className="size-3.5 text-amber-500" />{i.streaks.current}</p></div>
                    <div className="rounded-lg bg-muted/50 p-2"><p className="text-[10px] text-muted-foreground">Melhor</p><p className="text-sm font-semibold">{i.streaks.best}</p></div>
                    <div className="rounded-lg bg-muted/50 p-2"><p className="text-[10px] text-muted-foreground">7 dias</p><p className="text-sm font-semibold">{i.consistency7}%</p></div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Meta: {h.consistencyTarget}%</span>
                    <button disabled={pending} className="inline-flex items-center gap-1 hover:text-foreground" onClick={()=>startTransition(async()=>{ await toggleHabitStatusAction(h.id); })}>
                      {h.status==="paused" ? <><Play className="size-3" />Reativar</> : <><Pause className="size-3" />Pausar</>}
                    </button>
                  </div>
                  <MiniHeatmap logs={i.logs} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MiniHeatmap({ logs }: { logs: {date:string; done:boolean}[] }) {
  const days = 28;
  const today = todayISO();
  const set = new Set(logs.filter(l=>l.done).map(l=>l.date));
  const cells = Array.from({length:days}, (_,i)=>{
    const d = new Date(today+"T00:00:00"); d.setDate(d.getDate()-(days-1-i)); return d.toISOString().slice(0,10);
  });
  return (
    <div>
      <div className="mb-1 flex items-center gap-1 text-[10px] text-muted-foreground"><Calendar className="size-3" />Últimos 28 dias</div>
      <div className="grid grid-cols-14 gap-1">{cells.map((d)=> <div key={d} title={d} className={cn("h-2.5 rounded-[2px]", set.has(d)?"bg-emerald-500/80":"bg-muted")} />)}</div>
    </div>
  );
}

function HabitDialog({ areas, goals, categories, habit }: { areas: Option[]; goals: Option[]; categories: Option[]; habit?: HabitRow }) {
  const h = habit?.habit;
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string|null>(null);
  const [frequencyType, setFrequencyType] = useState(h?.frequencyType ?? "daily");
  const [status, setStatus] = useState(h?.status ?? "active");
  const [areaId, setAreaId] = useState(h?.areaId ?? "none");
  const [goalId, setGoalId] = useState(h?.goalId ?? "none");
  const [categoryId, setCategoryId] = useState(h?.categoryId ?? "none");
  const [days, setDays] = useState<number[]>((h?.daysOfWeek ?? "").split(",").filter(Boolean).map(Number));

  function toggleDay(d:number){ setDays((prev)=> prev.includes(d)?prev.filter(x=>x!==d):[...prev,d].sort()); }
  function onSubmit(fd: FormData) {
    setError(null);
    if(h) fd.set("id", h.id);
    fd.set("frequencyType", frequencyType); fd.set("status", status);
    fd.set("areaId", areaId==="none"?"":areaId); fd.set("goalId", goalId==="none"?"":goalId); fd.set("categoryId", categoryId==="none"?"":categoryId);
    fd.set("daysOfWeek", days.join(","));
    startTransition(async ()=>{ const r = h ? await updateHabitAction(fd) : await createHabitAction(fd); if(!r.ok){setError(r.error); return;} setOpen(false); });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={h ? <Button variant="ghost" size="icon" className="size-8 text-muted-foreground"><Pencil className="size-4" /></Button> : <Button><Plus className="size-4" />Novo hábito</Button>} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{h ? "Editar hábito" : "Novo hábito"}</DialogTitle></DialogHeader>
        <form action={onSubmit} className="space-y-4">
          <div className="space-y-2"><Label>Nome *</Label><Input name="name" defaultValue={h?.name ?? ""} required maxLength={120} /></div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={h?.description ?? ""} rows={2} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Frequência</Label><Select value={frequencyType} onValueChange={(v)=>{ if(v==="daily"||v==="specific_days"||v==="times_per_week"||v==="times_per_month") setFrequencyType(v); }}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="daily">Diariamente</SelectItem><SelectItem value="specific_days">Dias específicos</SelectItem><SelectItem value="times_per_week">Vezes por semana</SelectItem><SelectItem value="times_per_month">Vezes por mês</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>{frequencyType==="times_per_month"?"Vezes por mês":"Vezes por semana"}</Label><Input name="timesPerPeriod" type="number" min={1} max={31} defaultValue={h?.timesPerPeriod ?? 1} disabled={!(frequencyType==="times_per_week"||frequencyType==="times_per_month")} /></div>
          </div>
          {frequencyType==="specific_days" && (
            <div className="space-y-2"><Label>Dias da semana</Label><div className="flex flex-wrap gap-2">{DAYS.map((label,idx)=>(<button type="button" key={idx} onClick={()=>toggleDay(idx)} className={cn("rounded-full border px-2.5 py-1 text-xs", days.includes(idx)?"bg-primary text-primary-foreground border-primary":"text-muted-foreground")}>{label}</button>))}</div></div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Horário desejado</Label><Input name="timeOfDay" type="time" defaultValue={h?.timeOfDay ?? ""} /></div>
            <div className="space-y-2"><Label>Data de início</Label><Input name="startDate" type="date" defaultValue={h?.startDate ?? ""} /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Área da vida</Label><Select value={areaId} onValueChange={(v)=>v&&setAreaId(v)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">Sem área</SelectItem>{areas.map(a=><SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Meta vinculada</Label><Select value={goalId} onValueChange={(v)=>v&&setGoalId(v)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">Sem meta</SelectItem>{goals.map(g=><SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Categoria</Label><Select value={categoryId} onValueChange={(v)=>v&&setCategoryId(v)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">Sem categoria</SelectItem>{categories.map(c=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Meta de consistência (%)</Label><Input name="consistencyTarget" type="number" min={1} max={100} defaultValue={h?.consistencyTarget ?? 80} /></div>
          </div>
          <div className="space-y-2"><Label>Status</Label><Select value={status} onValueChange={(v)=>{ if(v==="active"||v==="paused"||v==="archived") setStatus(v); }}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="active">Ativo</SelectItem><SelectItem value="paused">Pausado</SelectItem><SelectItem value="archived">Arquivado</SelectItem></SelectContent></Select></div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={()=>setOpen(false)}>Cancelar</Button><Button type="submit" disabled={pending}>{pending?"Salvando...":"Salvar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
