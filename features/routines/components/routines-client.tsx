"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { createRoutineAction, updateRoutineAction, deleteRoutineAction, duplicateRoutineAction } from "../actions";

type Routine = { id:string; name:string; description:string|null; period:string; isActive:boolean };
const periodLabel: Record<string,string> = { morning:"Manhã", afternoon:"Tarde", night:"Noite", study:"Estudos", work:"Trabalho", weekend:"Fim de semana", custom:"Personalizada" };

export function RoutinesClient({ routines }: { routines: Routine[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><RoutineDialog /></div>
      {routines.length===0 ? <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Nenhuma rotina criada. Monte uma rotina para executar seu dia com consistência.</div> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {routines.map((r) => (
            <Card key={r.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><CardTitle className="text-base"><Link href={`/routines/${r.id}`} className="hover:underline">{r.name}</Link></CardTitle><CardDescription className="line-clamp-2">{r.description || "Sem descrição"}</CardDescription></div>
                  <RoutineDialog routine={r} />
                </div>
                <div className="flex gap-1.5"><Badge variant="secondary" className="text-[10px]">{periodLabel[r.period] ?? r.period}</Badge>{!r.isActive && <Badge variant="outline" className="text-[10px]">Inativa</Badge>}</div>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-2">
                <Link href={`/routines/${r.id}`} className="text-sm text-primary hover:underline">Executar rotina</Link>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" disabled={pending} onClick={()=>startTransition(async()=>{ await duplicateRoutineAction(r.id); })} aria-label="Duplicar"><Copy className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" disabled={pending} onClick={()=>{ if(confirm("Excluir esta rotina?")) startTransition(async()=>{ await deleteRoutineAction(r.id); }); }} aria-label="Excluir"><Trash2 className="size-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function RoutineDialog({ routine }: { routine?: Routine }) {
  const [open,setOpen]=useState(false); const [pending,startTransition]=useTransition(); const [error,setError]=useState<string|null>(null);
  const [period,setPeriod]=useState(routine?.period ?? "custom"); const [isActive,setIsActive]=useState(String(routine?.isActive ?? true));
  function onSubmit(fd:FormData){ setError(null); if(routine) fd.set("id", routine.id); fd.set("period", period); fd.set("isActive", isActive); startTransition(async()=>{ const r = routine? await updateRoutineAction(fd): await createRoutineAction(fd); if(!r.ok){setError(r.error); return;} setOpen(false); }); }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={routine ? <Button variant="ghost" size="icon" className="size-8 text-muted-foreground"><Pencil className="size-4" /></Button> : <Button><Plus className="size-4" />Nova rotina</Button>} />
      <DialogContent>
        <DialogHeader><DialogTitle>{routine?"Editar rotina":"Nova rotina"}</DialogTitle></DialogHeader>
        <form action={onSubmit} className="space-y-4">
          <div className="space-y-2"><Label>Nome *</Label><Input name="name" defaultValue={routine?.name ?? ""} required maxLength={120} /></div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={routine?.description ?? ""} rows={3} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Período</Label><Select value={period} onValueChange={(v)=>v&&setPeriod(v)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="morning">Manhã</SelectItem><SelectItem value="afternoon">Tarde</SelectItem><SelectItem value="night">Noite</SelectItem><SelectItem value="study">Estudos</SelectItem><SelectItem value="work">Trabalho</SelectItem><SelectItem value="weekend">Fim de semana</SelectItem><SelectItem value="custom">Personalizada</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Status</Label><Select value={isActive} onValueChange={(v)=>v&&setIsActive(v)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="true">Ativa</SelectItem><SelectItem value="false">Inativa</SelectItem></SelectContent></Select></div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={()=>setOpen(false)}>Cancelar</Button><Button type="submit" disabled={pending}>{pending?"Salvando...":"Salvar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
