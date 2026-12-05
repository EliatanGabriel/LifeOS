"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Check, X, TrendingUp, AlertTriangle, Info, RotateCcw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setInsightStateAction } from "../actions";
import type { Insight, InsightSeverity } from "../types";

const SEV: Record<InsightSeverity, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  info: { icon: Info, color: "text-sky-600" },
  positive: { icon: TrendingUp, color: "text-emerald-600" },
  warning: { icon: AlertTriangle, color: "text-amber-600" },
  critical: { icon: AlertTriangle, color: "text-destructive" },
};

const CAT_LABEL: Record<string, string> = { productivity: "Produtividade", habits: "Hábitos", goals: "Metas", finance: "Finanças", projects: "Projetos", knowledge: "Conhecimento" };

export function InsightsList({ insights }: { insights: Array<Insight & { status: "active" | "dismissed" | "resolved" }> }) {
  const router = useRouter();
  const [showInactive, setShowInactive] = React.useState(false);
  const active = insights.filter((i) => i.status === "active");
  const inactive = insights.filter((i) => i.status !== "active");
  const shown = showInactive ? insights : active;

  async function setState(id: string, status: "dismissed" | "resolved" | "active") { await setInsightStateAction(id, status); router.refresh(); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{active.length} insight(s) ativo(s)</p>
        {inactive.length > 0 ? <Button variant="ghost" size="sm" onClick={() => setShowInactive((v) => !v)}>{showInactive ? "Ocultar" : `Mostrar ignorados/resolvidos (${inactive.length})`}</Button> : null}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center"><Sparkles className="mx-auto size-5 text-muted-foreground" /><p className="mt-2 text-sm text-muted-foreground">Sem insights no momento. Continue registrando seus dados — só analisamos quando há informação suficiente.</p></div>
      ) : shown.map((i) => {
        const sev = SEV[i.severity]; const Icon = sev.icon;
        return (
          <div key={i.id} className={`rounded-lg border p-4 ${i.status !== "active" ? "opacity-50" : ""}`}>
            <div className="flex items-start gap-3">
              <Icon className={`mt-0.5 size-5 shrink-0 ${sev.color}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{i.title}</h3><span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{CAT_LABEL[i.category] ?? i.category}</span><span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">confiança {i.confidence}</span>{i.estimate ? <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-700">estimativa, não certeza</span> : null}{i.status !== "active" ? <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">{i.status === "resolved" ? "resolvido" : "ignorado"}</span> : null}</div>
                <p className="mt-1 text-sm text-muted-foreground">{i.description}</p>
                {i.suggestion ? <p className="mt-2 rounded-lg bg-muted/50 p-2 text-xs"><strong>Sugestão:</strong> {i.suggestion}</p> : null}
                <p className="mt-2 text-[11px] text-muted-foreground"><strong>Origem:</strong> {i.source}</p>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                {i.href ? <Link href={i.href} className="rounded p-1.5 text-muted-foreground hover:bg-accent" title="Abrir"><ArrowRight className="size-4" /></Link> : null}
                {i.status === "active" ? <>
                  <button title="Marcar como resolvido" onClick={() => setState(i.id, "resolved")} className="rounded p-1.5 text-emerald-600 hover:bg-emerald-500/10"><Check className="size-4" /></button>
                  <button title="Ignorar" onClick={() => setState(i.id, "dismissed")} className="rounded p-1.5 text-muted-foreground hover:bg-accent"><X className="size-4" /></button>
                </> : <button title="Reativar" onClick={() => setState(i.id, "active")} className="rounded p-1.5 hover:bg-accent"><RotateCcw className="size-4" /></button>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
