"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Play, Pause, Square, RotateCcw, CheckSquare, Clock, FolderKanban, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { addTimeEntryAction } from "../actions";
import { formatDuration } from "../format";

type TaskOpt = { id: string; title: string; status: string; priority: string; projectId: string | null; categoryId: string | null };
type ProjectOpt = { id: string; name: string };
type CatOpt = { id: string; name: string; color: string };

function pad(n: number) { return String(n).padStart(2, "0"); }
function clock(sec: number) { const s = Math.max(0, Math.round(sec)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`; }

export function FocusMode({ tasks, projects, categories }: { tasks: TaskOpt[]; projects: ProjectOpt[]; categories: CatOpt[] }) {
  const router = useRouter(); const { toast } = useToast();
  const [taskId, setTaskId] = React.useState<string>("");
  const task = tasks.find((t) => t.id === taskId) ?? null;
  const [title, setTitle] = React.useState("");
  const [projectId, setProjectId] = React.useState<string>("");
  const [categoryId, setCategoryId] = React.useState<string>("");
  const [mode, setMode] = React.useState<"countdown" | "stopwatch">("countdown");
  const [targetSec, setTargetSec] = React.useState(1500); // 25 min
  const [customMin, setCustomMin] = React.useState(25);
  const [elapsed, setElapsed] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  const [startedAt, setStartedAt] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // acumulado + início do trecho atual
  const baseRef = React.useRef(0);
  const tickStartRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const base = baseRef.current; const started = tickStartRef.current ?? Date.now();
      setElapsed(base + Math.floor((Date.now() - started) / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  function applyTask(tid: string) {
    setTaskId(tid);
    const t = tasks.find((x) => x.id === tid);
    if (t) { setTitle(t.title); setProjectId(t.projectId ?? ""); setCategoryId(t.categoryId ?? ""); }
  }

  function start() {
    baseRef.current = elapsed; tickStartRef.current = Date.now();
    if (!startedAt) setStartedAt(new Date().toISOString());
    setRunning(true);
  }
  function pause() {
    if (!running) return;
    baseRef.current = elapsed; tickStartRef.current = null; setRunning(false);
  }
  function reset() { setRunning(false); baseRef.current = 0; tickStartRef.current = null; setElapsed(0); setStartedAt(null); }

  const effectiveTitle = title.trim() || task?.title || "Sessão de foco";
  const remaining = mode === "countdown" ? Math.max(0, targetSec - elapsed) : elapsed;
  const pct = mode === "countdown" ? Math.min(100, Math.round((elapsed / Math.max(1, targetSec)) * 100)) : 0;

  async function finish() {
    pause();
    const durationSec = elapsed;
    if (durationSec < 1) { toast({ type: "error", title: "Sessão muito curta" }); return; }
    setSaving(true);
    const res = await addTimeEntryAction({
      taskId: taskId || null, projectId: projectId || task?.projectId || null, categoryId: categoryId || task?.categoryId || null,
      title: effectiveTitle, durationSec, startedAt, endedAt: new Date().toISOString(), kind: "focus",
    });
    setSaving(false);
    if (res.ok) { toast({ type: "success", title: `Tempo registrado: ${formatDuration(durationSec)}` }); reset(); router.refresh(); }
    else toast({ type: "error", title: res.error });
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Target className="size-4" />Modo Foco</CardTitle><CardDescription>Concentre-se em uma tarefa. Pausar, continuar e finalizar; o tempo é registrado.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        {/* seleção */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">Tarefa existente
            <select value={taskId} onChange={(e) => applyTask(e.target.value)} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm">
              <option value="">— Sessão livre / sem tarefa —</option>
              {tasks.map((t) => <option key={t.id} value={t.id}>{t.title}{t.status === "done" ? " (concluída)" : ""}</option>)}
            </select>
          </label>
          <label className="block text-sm">Título da sessão
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={task?.title ?? "No que você vai focar?"} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm" />
          </label>
          <label className="block text-sm">Projeto
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm">
              <option value="">Sem projeto</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="block text-sm">Categoria
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm">
              <option value="">Sem categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>

        {/* modo + duração */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border p-0.5">
            <button onClick={() => setMode("countdown")} className={`rounded-md px-3 py-1.5 text-xs ${mode === "countdown" ? "bg-primary text-primary-foreground" : ""}`}>Temporizador</button>
            <button onClick={() => setMode("stopwatch")} className={`rounded-md px-3 py-1.5 text-xs ${mode === "stopwatch" ? "bg-primary text-primary-foreground" : ""}`}>Cronômetro livre</button>
          </div>
          {mode === "countdown" ? (
            <div className="flex items-center gap-2 text-xs">
              <input type="number" min={1} max={600} value={customMin} onChange={(e) => { const v = Number(e.target.value); setCustomMin(v); setTargetSec(Math.max(60, v * 60)); }} className="w-16 rounded-lg border bg-background px-2 py-1.5" />
              <span className="text-muted-foreground">min</span>
              {[15, 25, 45, 60].map((m) => <button key={m} onClick={() => { setCustomMin(m); setTargetSec(m * 60); }} className="rounded-lg border px-2 py-1 hover:bg-muted">{m}</button>)}
            </div>
          ) : null}
        </div>

        {/* display */}
        <div className="rounded-xl border bg-muted/30 p-6 text-center">
          <p className="font-mono text-5xl font-semibold tabular-nums tracking-tight">{mode === "countdown" ? clock(remaining) : clock(elapsed)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{mode === "countdown" ? `${formatDuration(elapsed)} de ${formatDuration(targetSec)} · ${pct}%` : `${formatDuration(elapsed)} nesta sessão`}</p>
          {mode === "countdown" ? <div className="mx-auto mt-3 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div> : null}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {!running ? <Button onClick={start}><Play className="size-4" />{elapsed > 0 ? "Continuar" : "Iniciar"}</Button> : <Button variant="outline" onClick={pause}><Pause className="size-4" />Pausar</Button>}
            <Button variant="outline" onClick={reset}><RotateCcw className="size-4" />Reiniciar</Button>
            <Button variant="default" onClick={finish} disabled={saving || elapsed < 1}><Square className="size-4" />{saving ? "Salvando..." : "Finalizar"}</Button>
          </div>
          {task ? <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground"><CheckSquare className="size-3" />{task.title}</p> : null}
        </div>

        <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="size-3" />Ao finalizar, uma sessão é persistida em <code>time_entries</code> (tarefa/projeto/categoria, duração, início/fim). <FolderKanban className="size-3" /></p>
      </CardContent>
    </Card>
  );
}
