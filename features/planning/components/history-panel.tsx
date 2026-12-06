"use client";

import Link from "next/link";
import { Check, Circle, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CollapsibleSection } from "./collapsible-section";
import { cn } from "@/lib/utils";
import { formatDateBR } from "@/lib/utils";
import type { HistoryEntry, PlanningPeriod } from "../types";
import { PERIOD_LABELS } from "../types";

function href(period: PlanningPeriod, key: string): string {
  return `/planning?period=${period}&key=${encodeURIComponent(key)}`;
}

/** Histórico simples por período: salvos + períodos sem planejamento. */
export function HistoryPanel({ period, entries }: { period: PlanningPeriod; entries: HistoryEntry[] }) {
  const savedCount = entries.filter((e) => e.hasPlan).length;
  return (
    <CollapsibleSection
      title={`Histórico · ${PERIOD_LABELS[period]}`}
      description="Períodos anteriores, conteúdo salvo e lacunas sem planejamento"
      icon={<History className="size-4" />}
      aside={<Badge variant="outline" className="text-[10px]">{savedCount} salvo(s)</Badge>}
    >
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sem registros ainda.</p>
      ) : (
        <ul className="max-h-96 space-y-1.5 overflow-auto">
          {entries.map((e) => (
            <li key={e.key}>
              <Link
                href={href(period, e.key)}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors",
                  e.isCurrent ? "border-primary/40 bg-primary/5" : "border-border/60 hover:bg-muted/50",
                )}
              >
                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border", e.hasPlan ? "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "border-dashed border-border text-muted-foreground")}>
                  {e.hasPlan ? <Check className="size-3" /> : <Circle className="size-2.5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-medium">{e.label}</span>
                    {e.isCurrent ? <Badge variant="secondary" className="h-4 px-1 text-[10px]">atual</Badge> : null}
                    {!e.hasPlan ? <span className="text-[10px] text-muted-foreground">sem planejamento</span> : null}
                  </span>
                  {e.rangeLabel ? <span className="block text-xs text-muted-foreground">{e.rangeLabel}</span> : null}
                  {e.preview ? <span className="mt-0.5 block truncate text-xs text-muted-foreground">{e.preview}</span> : null}
                </span>
                {e.updatedAt ? <span className="hidden shrink-0 text-[10px] text-muted-foreground sm:block">editado {formatDateBR(e.updatedAt.slice(0, 10))}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </CollapsibleSection>
  );
}
