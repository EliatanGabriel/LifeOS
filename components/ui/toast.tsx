"use client";

import * as React from "react";
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "info" | "warning";
export type Toast = { id: string; type: ToastType; title: string; description?: string };

type ToastContextValue = { toast: (t: Omit<Toast, "id">) => void; dismiss: (id: string) => void };
const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const toast = React.useCallback((t: Omit<Toast, "id">) => {
    const id = crypto.randomUUID();
    setToasts((cur) => [...cur, { ...t, id }]);
    setTimeout(() => setToasts((cur) => cur.filter((x) => x.id !== id)), 4000);
  }, []);
  const dismiss = React.useCallback((id: string) => setToasts((cur) => cur.filter((x) => x.id !== id)), []);
  React.useEffect(() => {
    const handler = (e: Event) => toast((e as CustomEvent<Omit<Toast, "id">>).detail);
    window.addEventListener("lifeos:toast", handler);
    return () => window.removeEventListener("lifeos:toast", handler);
  }, [toast]);
  const value = React.useMemo(() => ({ toast, dismiss }), [toast, dismiss]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toaster toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

const ICONS: Record<ToastType, React.ComponentType<{ className?: string }>> = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };

export function Toaster({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end" aria-live="polite" role="status">
      {toasts.map((t) => {
        const Icon = ICONS[t.type];
        return (
          <div key={t.id} className={cn("pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-popover p-3 shadow-lg", t.type === "error" && "border-destructive/40", t.type === "success" && "border-emerald-500/30")}>
            <Icon className={cn("mt-0.5 size-4 shrink-0", t.type === "error" ? "text-destructive" : t.type === "success" ? "text-emerald-600 dark:text-emerald-400" : t.type === "warning" ? "text-amber-600" : "text-muted-foreground")} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{t.title}</p>
              {t.description ? <p className="mt-0.5 text-xs text-muted-foreground">{t.description}</p> : null}
            </div>
            <button onClick={() => onDismiss(t.id)} aria-label="Fechar" className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground"><X className="size-3.5" /></button>
          </div>
        );
      })}
    </div>
  );
}

/** helper standalone para uso fora de componentes React (usa evento) */
export function emitToast(t: Omit<Toast, "id">) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("lifeos:toast", { detail: t }));
}
