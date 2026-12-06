"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TaskForm } from "./task-form";

type Option = { id: string; name: string };

/** Botão "Nova tarefa" → modal (criação rápida + avançada). Remove formulário permanente da lateral. */
export function TaskCreateDialog({
  categories,
  projects,
  goals = [],
  areas = [],
  defaultProjectId,
  defaultGoalId,
  defaultAreaId,
  defaultDueDate,
  label = "Nova tarefa",
}: {
  categories: Option[];
  projects: Option[];
  goals?: Option[];
  areas?: Option[];
  defaultProjectId?: string;
  defaultGoalId?: string;
  defaultAreaId?: string;
  defaultDueDate?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" className="gap-1.5"><Plus className="size-4" /> {label}</Button>} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>Nova tarefa</DialogTitle></DialogHeader>
        <TaskForm
          formId="task-create-dialog-form"
          categories={categories}
          projects={projects}
          goals={goals}
          areas={areas}
          defaultProjectId={defaultProjectId}
          defaultGoalId={defaultGoalId}
          defaultAreaId={defaultAreaId}
          defaultDueDate={defaultDueDate}
          onSuccess={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
