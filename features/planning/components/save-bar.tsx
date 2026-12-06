"use client";

import { AlertCircle, Check, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SaveStatus } from "./use-plan-save";

export function SaveBar({ status, error, savedAt, pending, onSave, dirty }: { status: SaveStatus; error: string | null; savedAt: Date | null; pending: boolean; onSave: () => void; dirty?: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-2 border-t border-border/60 bg-background/95 px-4 py-3 backdrop-blur sm:-mx-0 sm:rounded-b-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-h-5 text-xs" aria-live="polite">
          {status === "saving" || pending ? (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> Salvando…</span>
          ) : status === "error" ? (
            <span className="inline-flex items-center gap-1.5 text-destructive"><AlertCircle className="size-3.5" /> {error ?? "Erro ao salvar"}</span>
          ) : status === "saved" ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <Check className="size-3.5" /> Salvo{savedAt ? ` às ${savedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : ""}
            </span>
          ) : dirty ? (
            <span className="text-muted-foreground">Alterações não salvas</span>
          ) : (
            <span className="text-muted-foreground/70">Tudo salvo</span>
          )}
        </div>
        <Button type="button" onClick={onSave} disabled={pending} className={cn("min-w-32")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Salvar
        </Button>
      </div>
    </div>
  );
}
