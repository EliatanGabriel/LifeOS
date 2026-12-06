import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatCardProps = {
  icon?: ReactNode;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  /** classes do wrapper do ícone (ex.: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"); funde via tailwind-merge */
  accent?: string;
  /** alias de `accent` */
  iconWrap?: string;
  className?: string;
  valueClassName?: string;
};

/** Card de indicador compacto e consistente em todo o LifeOS. */
export function StatCard({ icon, label, value, sub, accent, iconWrap, className, valueClassName }: StatCardProps) {
  return (
    <Card className={className}>
      <CardContent className="flex items-center gap-3 p-4">
        {icon ? <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary", iconWrap, accent)}>{icon}</span> : null}
        <div className="min-w-0">
          <p className={cn("text-2xl font-semibold leading-none tabular-nums", valueClassName)}>{value}</p>
          <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
          {sub ? <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</p> : null}
        </div>
      </CardContent>
    </Card>
  );
}
