"use client";
import { useMemo, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveWheelAssessmentAction, deleteWheelAssessmentAction } from "../actions";
import { todayISO, formatDateBR } from "@/lib/utils";

type Area = { id:string; name:string; color:string };
type Assessment = { id:string; date:string; notes:string|null };
type Score = { assessmentId:string; areaId:string; areaName:string; score:number };

function Radar({ scores }: { scores: {label:string; value:number; color:string}[] }) {
  const size = 280; const cx=140; const cy=140; const r=100; const n=scores.length||1;
  const pt = (i:number, val:number) => { const a = (-Math.PI/2) + (i*2*Math.PI/n); const rr = (val/100)*r; return [cx + rr*Math.cos(a), cy + rr*Math.sin(a)]; };
  const poly = scores.map((s,i)=>pt(i,s.value).join(",")).join(" ");
  const rings = [20,40,60,80,100];
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[320px]">
      {rings.map((rv)=> <polygon key={rv} points={scores.map((_,i)=>pt(i,rv).join(",")).join(" ")} fill="none" stroke="currentColor" opacity="0.12" />)}
      {scores.map((_,i)=>{ const [x,y]=pt(i,100); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" opacity="0.12" />; })}
      <polygon points={poly} fill="rgba(16,185,129,0.16)" stroke="rgb(16,185,129)" strokeWidth="2" />
      {scores.map((s,i)=>{ const [x,y]=pt(i,s.value); const [lx,ly]=pt(i,112); return <g key={i}><circle cx={x} cy={y} r="3" fill={s.color || "rgb(59,130,246)"} /><text x={lx} y={ly} textAnchor="middle" fontSize="8" fill="currentColor" opacity="0.8">{s.label.length>12?s.label.slice(0,12)+"…":s.label}</text></g>; })}
    </svg>
  );
}

export function WheelClient({ areas, assessments, scores, smart = [] }: { areas: Area[]; assessments: Assessment[]; scores: Score[]; smart?: Array<{ areaId: string; areaName: string; score100: number; color?: string }> }) {
  const [values, setValues] = useState<Record<string, number>>(() => Object.fromEntries(areas.map(a=>[a.id,5])));
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(assessments[0]?.id ?? null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string|null>(null);

  const byAssessment = useMemo(() => {
    const m = new Map<string, Score[]>();
    for (const s of scores) { const a=m.get(s.assessmentId)??[]; a.push(s); m.set(s.assessmentId,a); }
    return m;
  }, [scores]);

  const selected = assessments.find(a=>a.id===selectedId) ?? assessments[0];
  const selectedScores = selected ? (byAssessment.get(selected.id) ?? []) : [];

  function submit() {
    setError(null);
    const payload = areas.map(a=>({ areaId:a.id, areaName:a.name, score: values[a.id] ?? 5 }));
    const fd = new FormData(); fd.set("date", date); fd.set("notes", notes); fd.set("scores", JSON.stringify(payload));
    startTransition(async()=>{ const r = await saveWheelAssessmentAction(fd); if(!r.ok){setError(r.error); return;} setNotes(""); });
  }

  // radar reflete a Roda inteligente (0-100, manual ou automático); fallback legado 1-10*10
  const radarData = areas.map((area) => {
    const smartV = smart.find((x) => x.areaId === area.id);
    const legacy = selectedScores.find((s) => s.areaId === area.id);
    const draft = !selectedScores.length ? (values[area.id] ?? 5) * 10 : null;
    const value = smartV ? smartV.score100 : (legacy ? (Number(legacy.score) || 0) * 10 : (draft ?? 50));
    return { label: area.name, value, color: area.color ?? "#3b82f6" };
  });

  const avg = radarData.length ? Math.round(radarData.reduce((a,b)=>a+b.value,0)/radarData.length) : 0;
  const weakest = [...radarData].sort((a,b)=>a.value-b.value)[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader><CardTitle className="text-base">Roda da Vida</CardTitle><CardDescription>{selected ? `Avaliação de ${formatDateBR(selected.date)}` : "Faça sua primeira avaliação para ver o gráfico."}</CardDescription></CardHeader>
          <CardContent>
            {areas.length===0 ? <p className="text-sm text-muted-foreground">Cadastre áreas da vida para usar a roda.</p> : (
              <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
                <Radar scores={radarData} />
                <div className="space-y-3">
                  <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Média geral</p><p className="text-2xl font-semibold">{avg}</p></div>
                  {weakest && <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Área que precisa de atenção</p><p className="text-sm font-medium">{weakest.label}</p><p className="text-xs text-muted-foreground">Nota {weakest.value}/100</p></div>}
                  <div className="space-y-2 max-h-64 overflow-auto">{radarData.map((s)=>(<div key={s.label} className="flex items-center gap-2 text-xs"><span className="size-2 rounded-full" style={{backgroundColor:s.color}} /><span className="flex-1 truncate text-muted-foreground">{s.label}</span><span className="font-medium">{s.value}</span></div>))}</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Nova avaliação</CardTitle><CardDescription>Atribua notas de 1 a 10 para cada área.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2"><Label>Data</Label><Input type="date" value={date} onChange={(e)=>setDate(e.target.value)} /></div>
            <div className="max-h-72 space-y-2 overflow-auto pr-1">
              {areas.map((a)=>(
                <div key={a.id} className="flex items-center gap-3"><span className="size-2 rounded-full" style={{backgroundColor:a.color}} /><span className="flex-1 text-sm truncate">{a.name}</span><Input type="number" min={1} max={10} value={values[a.id] ?? 5} onChange={(e)=>setValues(v=>({...v,[a.id]: Math.max(1,Math.min(10,Number(e.target.value||1)))}))} className="w-20" /></div>
              ))}
            </div>
            <div className="space-y-2"><Label>Observações</Label><Textarea value={notes} onChange={(e)=>setNotes(e.target.value)} rows={3} /></div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button onClick={submit} disabled={pending || areas.length===0} className="w-full">{pending?"Salvando...":"Salvar avaliação"}</Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Histórico de avaliações</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {assessments.length===0 ? <p className="text-sm text-muted-foreground">Nenhuma avaliação registrada.</p> : assessments.map((a)=> (
            <div key={a.id} className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${selectedId===a.id?"bg-accent/30": ""}`}>
              <button className="min-w-0 flex-1 text-left" onClick={()=>setSelectedId(a.id)}>
                <p className="text-sm font-medium">{formatDateBR(a.date)}</p>
                <p className="text-xs text-muted-foreground truncate">{a.notes || "Sem observações"}</p>
              </button>
              <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" disabled={pending} onClick={()=>{ if(confirm("Excluir esta avaliação?")) startTransition(async()=>{ await deleteWheelAssessmentAction(a.id); }); }}><Trash2 className="size-4" /></Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
