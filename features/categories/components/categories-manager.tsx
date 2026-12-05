"use client";
import { useState, useTransition } from "react";
import { Plus, Pencil, Trash2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCategoryAction, updateCategoryAction, deleteCategoryAction } from "../actions";

type Category = { id:string; name:string; color:string; icon:string; description:string|null };

export function CategoriesManager({ categories }: { categories: Category[] }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{categories.length} categoria(s)</p>
        <CategoryDialog />
      </div>
      {categories.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center"><Tag className="mx-auto mb-3 size-8 text-muted-foreground/60" /><p className="text-sm font-medium">Nenhuma categoria</p><p className="mt-1 text-sm text-muted-foreground">Crie categorias para organizar tarefas, projetos e eventos.</p></div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => <CategoryCard key={c.id} category={c} />)}
        </div>
      )}
    </div>
  );
}

function CategoryCard({ category: c }: { category: Category }) {
  const [pending, startTransition] = useTransition();
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="size-4 shrink-0 rounded-full border" style={{ backgroundColor: c.color }} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{c.name}</p>
            <p className="truncate text-xs text-muted-foreground">{c.description || c.icon}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <CategoryDialog category={c} />
          <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" disabled={pending} aria-label="Excluir" onClick={()=>{ if(confirm("Excluir esta categoria? Os itens vinculados permanecerão, sem categoria.")) startTransition(async()=>{ await deleteCategoryAction(c.id); }); }}><Trash2 className="size-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}

function CategoryDialog({ category }: { category?: Category }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string|null>(null);
  const [color, setColor] = useState(category?.color ?? "#64748b");
  function onSubmit(fd: FormData) {
    setError(null);
    if (category) fd.set("id", category.id);
    fd.set("color", color);
    startTransition(async () => {
      const r = category ? await updateCategoryAction(fd) : await createCategoryAction(fd);
      if (!r.ok) { setError(r.error); return; }
      setOpen(false);
      if (!category) setColor("#64748b");
    });
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={category ? <Button variant="ghost" size="icon" className="size-8 text-muted-foreground"><Pencil className="size-4" /></Button> : <Button><Plus className="size-4" />Nova categoria</Button>} />
      <DialogContent>
        <DialogHeader><DialogTitle>{category ? "Editar categoria" : "Nova categoria"}</DialogTitle></DialogHeader>
        <form action={onSubmit} className="space-y-4">
          <div className="space-y-2"><Label>Nome *</Label><Input name="name" defaultValue={category?.name ?? ""} required maxLength={60} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Cor</Label><div className="flex gap-2"><Input type="color" value={color} onChange={(e)=>setColor(e.target.value)} className="h-10 w-14 p-1" /><Input value={color} onChange={(e)=>setColor(e.target.value)} maxLength={7} /></div></div>
            <div className="space-y-2"><Label>Ícone (nome)</Label><Input name="icon" defaultValue={category?.icon ?? "Tag"} maxLength={40} placeholder="Tag, Briefcase..." /></div>
          </div>
          <div className="space-y-2"><Label>Descrição</Label><Input name="description" defaultValue={category?.description ?? ""} maxLength={200} /></div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={()=>setOpen(false)}>Cancelar</Button><Button type="submit" disabled={pending}>{pending?"Salvando...":"Salvar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
