"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type CollapsibleSectionProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  /** Badge à direita do título (ex.: contagem). */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Seção expansível para evitar formulários com todos os campos abertos. */
export function CollapsibleSection({ title, description, icon, defaultOpen = false, aside, children, className }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={cn("rounded-xl border border-border/70 bg-card/50", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-xl"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {icon ? <span className="text-muted-foreground">{icon}</span> : null}
          <span className="min-w-0">
            <span className="block text-sm font-medium text-foreground">{title}</span>
            {description ? <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span> : null}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {aside}
          <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
        </span>
      </button>
      {open ? <div className="space-y-4 border-t border-border/60 px-4 py-4">{children}</div> : null}
    </section>
  );
}

/** Campo com label. */
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-muted-foreground/80">{hint}</span> : null}
    </label>
  );
}
