"use client";

import { Check, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Option = { id: string; label: string; meta?: string };

/** Seleção múltipla simples (checkboxes em lista rolável). */
export function MultiSelect({ label, options, selected, onChange, emptyHint }: { label: string; options: Option[]; selected: string[]; onChange: (ids: string[]) => void; emptyHint?: string }) {
  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  return (
    <div className="space-y-1.5">
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Link2 className="size-3.5" /> {label}
      </span>
      {options.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">{emptyHint ?? "Nenhum registro disponível."}</p>
      ) : (
        <div className="max-h-40 space-y-1 overflow-auto rounded-lg border border-border/70 p-1.5">
          {options.map((o) => {
            const active = selected.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => toggle(o.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                  active ? "bg-primary/10 text-foreground" : "hover:bg-muted",
                )}
                aria-pressed={active}
              >
                <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", active ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                  {active ? <Check className="size-3" /> : null}
                </span>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.meta ? <span className="shrink-0 text-xs text-muted-foreground">{o.meta}</span> : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
