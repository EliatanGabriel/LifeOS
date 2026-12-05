"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { /* nunca expõe internals; erro já sanitizado no servidor */ }, [error]);
  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
      <AlertTriangle className="mx-auto size-6 text-destructive" />
      <h2 className="mt-3 text-lg font-semibold">Algo deu errado</h2>
      <p className="mt-1 text-sm text-muted-foreground">Ocorreu um erro ao carregar esta página. Tente novamente ou volte ao dashboard.</p>
      <div className="mt-4 flex justify-center gap-2">
        <Button variant="outline" onClick={reset}><RotateCcw className="size-4" />Tentar novamente</Button>
        <Link href="/dashboard"><Button variant="ghost"><Home className="size-4" />Dashboard</Button></Link>
      </div>
    </div>
  );
}
