"use client";
import { useState, useTransition } from "react";
import { Plus, FolderKanban, Pencil, Trash2, Calendar, List, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { createProjectAction, updateProjectAction, deleteProjectAction } from "../actions";
import { formatDateBR, cn } from "@/lib/utils";
import Link from "next/link";

type Project = { id:string; name:string; description:string|null; status:"active"|"paused"|"done"|"archived"; priority:"low"|"medium"|"high"|"urgent"; startDate:string|null; dueDate:string|null; categoryId:string|null; notes:string|null; categoryName:string|null; categoryColor:string|null; taskCount:number; doneCount:number; progress:number; };
type Cat = { id:string; name:string };

const statusLabel = { active:"Ativo", paused:"Pausado", done:"Concluído", archived:"Arquivado" } as const;
const priorityLabel = { low:"Baixa", medium:"Média", high:"Alta", urgent:"Urgente" } as const;
const statusClass = { active:"bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300", paused:"bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300", done:"bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300", archived:"bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" } as const;

export function ProjectsClient({ projects, categories }: { projects: Project[]; categories: Cat[] }) {
  const [mode, setMode] = useState<"cards"|"list">("cards");
  const [filter, setFilter] = useState("all");
  const visible = projects.filter((p) => filter === "all" ? p.status !== "archived" : p.status === filter);
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {([["all","Ativos"],["active","Em andamento"],["paused","Pausados"],["done","Concluídos"],["archived","Arquivados"]] as const).map(([k,l]) => (
            <button key={k} onClick={()=>setFilter(k)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", filter===k?"bg-primary text-primary-foreground border-primary":"bg-background text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border p-0.5">
            <Button type="button" variant={mode==="cards"?"secondary":"ghost"} size="icon" className="size-8" onClick={()=>setMode("cards")}><LayoutGrid className="size-4"/></Button>
            <Button type="button" variant={mode==="list"?"secondary":"ghost"} size="icon" className="size-8" onClick={()=>setMode("list")}><List className="size-4"/></Button>
          </div>
          <ProjectDialog categories={categories} />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center"><FolderKanban className="mx-auto mb-3 size-8 text-muted-foreground/60" /><p className="text-sm font-medium">Nenhum projeto aqui</p><p className="mt-1 text-sm text-muted-foreground">Crie um projeto para organizar tarefas e acompanhar progresso.</p></div>
      ) : mode === "list" ? (
        <div className="divide-y rounded-xl border bg-card">
          {visible.map((p) => <ProjectRow key={p.id} project={p} categories={categories} />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((p) => <ProjectCard key={p.id} project={p} categories={categories} />)}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project: p, categories }: { project: Project; categories: Cat[] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="space-y-2 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <CardTitle className="text-base truncate"><Link href={`/projects/${p.id}`} className="hover:underline">{p.name}</Link></CardTitle>
            {p.description && <CardDescription className="line-clamp-2">{p.description}</CardDescription>}
          </div>
          <ProjectDialog categories={categories} project={p} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary" className={cn("border-0 text-[10px]", statusClass[p.status])}>{statusLabel[p.status]}</Badge>
          <Badge variant="outline" className="text-[10px]">{priorityLabel[p.priority]}</Badge>
          {p.categoryName && <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"><span className="size-2 rounded-full" style={{backgroundColor:p.categoryColor ?? "#64748b"}} />{p.categoryName}</span>}
        </div>
      </CardHeader>
      <CardContent className="mt-auto space-y-3">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground"><span>Progresso</span><span>{p.progress}%</span></div>
          <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary transition-all" style={{width:`${p.progress}%`}} /></div>
          <p className="mt-1 text-[11px] text-muted-foreground">{p.doneCount}/{p.taskCount} tarefas concluídas</p>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">{p.dueDate ? <><Calendar className="size-3.5" />{formatDateBR(p.dueDate)}</> : "Sem prazo"}</span>
          <Link href={`/projects/${p.id}`} className="text-primary hover:underline">Abrir</Link>
        </div>
      </CardContent>
    </Card>
  );
}

function ProjectRow({ project: p, categories }: { project: Project; categories: Cat[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/projects/${p.id}`} className="text-sm font-medium hover:underline">{p.name}</Link>
          <Badge variant="secondary" className={cn("border-0 text-[10px]", statusClass[p.status])}>{statusLabel[p.status]}</Badge>
          {p.categoryName && <span className="text-[10px] text-muted-foreground">{p.categoryName}</span>}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{p.doneCount}/{p.taskCount} tarefas • {p.progress}% {p.dueDate ? `• prazo ${formatDateBR(p.dueDate)}` : ""}</p>
      </div>
      <div className="flex items-center gap-1">
        <ProjectDialog categories={categories} project={p} />
        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" disabled={pending} aria-label="Excluir" onClick={()=>{ if(confirm("Excluir este projeto? As tarefas vinculadas não serão apagadas.")) startTransition(async()=>{await deleteProjectAction(p.id);}); }}><Trash2 className="size-4" /></Button>
      </div>
    </div>
  );
}

function ProjectDialog({ categories, project }: { categories: Cat[]; project?: Project }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(project?.status ?? "active");
  const [priority, setPriority] = useState(project?.priority ?? "medium");
  const [categoryId, setCategoryId] = useState(project?.categoryId ?? "none");
  function onSubmit(fd: FormData) {
    setError(null);
    if (project) fd.set("id", project.id);
    fd.set("status", status); fd.set("priority", priority); fd.set("categoryId", categoryId === "none" ? "" : categoryId);
    startTransition(async () => {
      const r = project ? await updateProjectAction(fd) : await createProjectAction(fd);
      if (!r.ok) { setError(r.error); return; }
      setOpen(false);
    });
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={project ? <Button variant="ghost" size="icon" className="size-8 text-muted-foreground"><Pencil className="size-4" /></Button> : <Button><Plus className="size-4" />Novo projeto</Button>} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{project ? "Editar projeto" : "Novo projeto"}</DialogTitle></DialogHeader>
        <form action={onSubmit} className="space-y-4">
          <div className="space-y-2"><Label>Nome *</Label><Input name="name" defaultValue={project?.name ?? ""} required maxLength={120} /></div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea name="description" defaultValue={project?.description ?? ""} rows={3} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Status</Label><Select value={status} onValueChange={(v)=>v&&setStatus(v as typeof status)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="active">Ativo</SelectItem><SelectItem value="paused">Pausado</SelectItem><SelectItem value="done">Concluído</SelectItem><SelectItem value="archived">Arquivado</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Prioridade</Label><Select value={priority} onValueChange={(v)=>v&&setPriority(v as typeof priority)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="low">Baixa</SelectItem><SelectItem value="medium">Média</SelectItem><SelectItem value="high">Alta</SelectItem><SelectItem value="urgent">Urgente</SelectItem></SelectContent></Select></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Início</Label><Input name="startDate" type="date" defaultValue={project?.startDate ?? ""} /></div>
            <div className="space-y-2"><Label>Conclusão</Label><Input name="dueDate" type="date" defaultValue={project?.dueDate ?? ""} /></div>
          </div>
          <div className="space-y-2"><Label>Categoria</Label><Select value={categoryId} onValueChange={(v)=>v&&setCategoryId(v)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">Sem categoria</SelectItem>{categories.map(c=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label>Observações</Label><Textarea name="notes" defaultValue={project?.notes ?? ""} rows={3} /></div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={()=>setOpen(false)}>Cancelar</Button><Button type="submit" disabled={pending}>{pending?"Salvando...":"Salvar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
