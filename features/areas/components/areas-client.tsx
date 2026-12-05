"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createAreaAction, updateAreaAction, deleteAreaAction } from "../actions";

type Area = { id:string; name:string; description:string|null; color:string; icon:string; order:number };
type Stat = { goals:number; activeGoals:number; doneGoals:number; projects:number; tasks:number; habits:number; progress:number };

export function AreasClient({ areas, stats }: { areas: Area[]; stats: Record<string, Stat> }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><AreaDialog /></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {areas.map((a) => {
          const s = stats[a.id] ?? { goals:0,activeGoals:0,doneGoals:0,projects:0,tasks:0,habits:0,progress:0 };
          return (
            <Card key={a.id} className="overflow-hidden">
              <div className="h-1.5 w-full" style={{backgroundColor:a.color}} />
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-base"><Link href={`/areas/${a.id}`} className="hover:underline">{a.name}</Link></CardTitle>
                    <CardDescription className="line-clamp-2">{a.description || "Sem descrição"}</CardDescription>
                  </div>
                  <AreaDialog area={a} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Progresso</span><span>{s.progress}%</span></div>
                  <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{width:`${s.progress}%`, backgroundColor:a.color}} /></div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-md bg-muted/50 p-2"><p className="font-semibold text-foreground">{s.goals}</p><p className="text-muted-foreground">Metas</p></div>
                  <div className="rounded-md bg-muted/50 p-2"><p className="font-semibold text-foreground">{s.projects}</p><p className="text-muted-foreground">Projetos</p></div>
                  <div className="rounded-md bg-muted/50 p-2"><p className="font-semibold text-foreground">{s.habits}</p><p className="text-muted-foreground">Hábitos</p></div>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{s.tasks} tarefa(s)</span>
                  <Link href={`/areas/${a.id}`} className="text-primary hover:underline">Ver área</Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function AreaDialog({ area }: { area?: Area }) {
  const [open,setOpen]=useState(false); const [pending,startTransition]=useTransition(); const [error,setError]=useState<string|null>(null);
  const [color,setColor]=useState(area?.color ?? "#64748b");
  function onSubmit(fd:FormData){ setError(null); if(area) fd.set("id", area.id); fd.set("color", color); startTransition(async()=>{ const r = area? await updateAreaAction(fd): await createAreaAction(fd); if(!r.ok){setError(r.error); return;} setOpen(false); }); }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={area ? <Button variant="ghost" size="icon" className="size-8 text-muted-foreground"><Pencil className="size-4" /></Button> : <Button><Plus className="size-4" />Nova área</Button>} />
      <DialogContent>
        <DialogHeader><DialogTitle>{area?"Editar área":"Nova área"}</DialogTitle></DialogHeader>
        <form action={onSubmit} className="space-y-4">
          <div className="space-y-2"><Label>Nome *</Label><Input name="name" defaultValue={area?.name ?? ""} required maxLength={80} /></div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={area?.description ?? ""} rows={3} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Cor</Label><div className="flex gap-2"><Input type="color" value={color} onChange={(e)=>setColor(e.target.value)} className="h-10 w-14 p-1" /><Input value={color} onChange={(e)=>setColor(e.target.value)} maxLength={7} /></div></div>
            <div className="space-y-2"><Label>Ícone (nome Lucide)</Label><Input name="icon" defaultValue={area?.icon ?? "Circle"} maxLength={40} /></div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-between gap-2">{area ? <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" disabled={pending} onClick={()=>{ if(confirm("Excluir esta área? Os itens vinculados permanecerão sem área.")) startTransition(async()=>{ await deleteAreaAction(area.id); setOpen(false); }); }}>Excluir</Button> : <span />}<div className="flex gap-2"><Button type="button" variant="ghost" onClick={()=>setOpen(false)}>Cancelar</Button><Button type="submit" disabled={pending}>{pending?"Salvando...":"Salvar"}</Button></div></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
